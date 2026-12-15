//! Offline Wesley external target for the frozen review example.
#![forbid(unsafe_code)]
use amblicit_syntax::{LawpackAuthoringDefinition, author_lawpack};
use serde_json::{Value as V, json};
use sha2::{Digest, Sha256};
use std::{collections::BTreeMap, fs, path::Path};

type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;
fn sha(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}

fn field_type(f: &V) -> Result<String> {
    let t = &f["type"];
    let name = t["base"].as_str().ok_or("missing type")?;
    if t["nullable"] != false || t.get("listWrappers").is_some() || f.get("defaultValue").is_some()
    {
        return Err("unsupported optional, nested or default field".into());
    }
    match &t["isList"] {
        V::Bool(false) => Ok(name.to_owned()),
        V::Bool(true) if t["listItemNullable"] == false => Ok(format!("[{name}]")),
        _ => Err("unsupported list".into()),
    }
}

fn project(ir: &V) -> Result<V> {
    if ir["version"] != "1.0.0" {
        return Err("unexpected IR version".into());
    }
    let mut p = json!({"nodes":{},"edges":{},"operations":{},"query":{}});
    for t in ir["types"].as_array().ok_or("missing types")? {
        let name = t["name"].as_str().ok_or("missing name")?;
        if t["kind"] == "SCALAR" && matches!(name, "Revision" | "SourceRef") {
            continue;
        }
        if t["kind"] != "OBJECT" {
            return Err("unsupported type".into());
        }
        let root = matches!(name, "Mutation" | "Query");
        if !root && t["directives"] != json!({"node":true}) {
            return Err("expected node".into());
        }
        for f in t["fields"].as_array().ok_or("missing fields")? {
            let key = f["name"].as_str().ok_or("missing field name")?;
            let ty = field_type(f)?;
            let d = &f["directives"];
            if root {
                let mut args = json!({});
                for a in f["arguments"].as_array().ok_or("expected arguments")? {
                    args[a["name"].as_str().ok_or("unnamed argument")?] = json!(field_type(a)?);
                }
                if name == "Query" {
                    p["query"][key] = json!([args, ty]);
                    continue;
                }
                let r = &d["requires"];
                if r["effect"] != "create" {
                    return Err("unsupported effect".into());
                }
                let cap = r["capability"].as_str().ok_or("missing capability")?;
                if !matches!(cap, "claims.assert" | "claims.attach") {
                    return Err("unknown capability".into());
                }
                p["operations"][key] = json!([args, ty, cap, "create"]);
            } else {
                if let Some(e) = d.get("edge") {
                    let edge = e["name"].as_str().ok_or("missing edge name")?;
                    if p["edges"].get(edge).is_some() {
                        return Err("duplicate edge".into());
                    }
                    let ordered = e["ordered"].as_bool().ok_or("missing order")?;
                    p["edges"][edge] = json!([name, key, ty.trim_matches(['[', ']']), ordered]);
                } else if !matches!(ty.as_str(), "ID" | "Boolean" | "SourceRef" | "Revision") {
                    return Err("missing edge".into());
                }
                p["nodes"][name][key] = json!(ty);
            }
        }
    }
    Ok(p)
}

fn upper(s: &str) -> String {
    let mut name = s.to_owned();
    if let Some(first) = name.get_mut(..1) {
        first.make_ascii_uppercase()
    }
    name
}
fn record(fields: &V) -> Result<String> {
    let mut items = BTreeMap::new();
    for (name, ty) in fields.as_object().ok_or("missing record")? {
        let wire = match ty.as_str() {
            Some("Boolean") => "Bool",
            Some("ID" | "SourceRef" | "Revision") => "String<max=64>",
            _ => continue, // Relations have their own declarations.
        };
        items.insert(name, format!("{name}:{wire}"));
    }
    Ok(format!(
        "Record<{}>",
        items.into_values().collect::<Vec<_>>().join(",")
    ))
}
fn law(p: &V, profile: &str) -> Result<V> {
    let mut types = vec![];
    let mut effects = vec![];
    for (node, fields) in p["nodes"].as_object().ok_or("nodes")? {
        types.push(json!({"coordinate":format!("claims@1.{node}"),"definition":record(fields)?}));
    }
    for (edge, relation) in p["edges"].as_object().ok_or("edges")? {
        let from = relation[0].as_str().ok_or("from")?;
        let to = relation[2].as_str().ok_or("to")?;
        let order = if relation[3] == true {
            ",ordinal:U32"
        } else {
            ""
        };
        types.push(json!({"coordinate":format!("claims@1.{}",upper(edge)),
 "definition":format!("Record<from{from}:String<max=64>{order},to{to}:String<max=64>>")}));
    }
    for (op, info) in p["operations"].as_object().ok_or("operations")? {
        let input = format!("claims@1.{}Input", upper(op));
        types.push(json!({"coordinate":input,"definition":record(&info[0])?}));
        effects.push(
            json!({"coordinate":format!("claims@1.{op}"),"inputType":input,
 "outputType":format!("claims@1.{}",info[1].as_str().ok_or("result")?),
 "executionClass":"runtime","effectKindHint":info[3],"footprintObligation":info[2],
 "costObligation":"claims@1.budget","guardSupport":false}),
        );
    }
    Ok(
        json!({"schema":"edict.lawpack-authoring/v1","id":"claims","version":"1",
 "acceptedCoreAbi":["edict.core/v1"],"exportsCoordinate":"claims.exports/v1",
 "exports":{"types":types,"effects":effects},
 "verifier":{"class":"declarative","ruleset":{"id":"claims.oracle/v1","digest":format!("sha256:{}",sha(include_bytes!("oracle.mjs")))}},
 "compatibility":{"id":"claims.profile/v1","digest":format!("sha256:{profile}")},
 "conformanceFixtureCorpus":{"id":"claims.vectors/v1","digest":format!("sha256:{}",sha(include_bytes!("vectors.json")))}}),
    )
}

fn main() -> Result<()> {
    let args: Vec<_> = std::env::args().collect();
    let [_, source, output] = args.as_slice() else {
        return Err("expected SDL and output directory".into());
    };
    let path = Path::new(output);
    let sdl = fs::read_to_string(source)?;
    let ir = serde_json::to_value(wesley_core::lower_schema_sdl(&sdl)?)?;
    let p = project(&ir)?;
    let bytes = serde_json::to_vec_pretty(&p)?;
    let def = law(&p, &sha(&bytes))?;
    let typed: LawpackAuthoringDefinition = serde_json::from_value(def.clone())?;
    let authored = author_lawpack(&typed, &[]).map_err(|errors| format!("{errors:?}"))?;
    fs::create_dir(path)?;
    fs::write(path.join("profile.json"), bytes)?;
    fs::write(path.join("ir.json"), serde_json::to_vec_pretty(&ir)?)?;
    fs::write(path.join("lawpack.json"), serde_json::to_vec_pretty(&def)?)?;
    for artifact in authored.artifacts() {
        let file = path.join(artifact.path());
        fs::create_dir_all(file.parent().ok_or("artifact path")?)?;
        fs::write(file, artifact.bytes())?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use amblicit_syntax::{LawpackAuthoringFailureCause, LawpackValidationFailureKind};
    use std::process::Command;

    const SDL: &str = include_str!("claims.graphql");

    fn projection(sdl: &str) -> Result<V> {
        project(&serde_json::to_value(wesley_core::lower_schema_sdl(sdl)?)?)
    }

    // Exercise the independent expectations on the input side of the blocked gate.
    fn oracle(profile: &V) -> Result<bool> {
        let file = Path::new("target").join(format!("oracle-{}.json", std::process::id()));
        fs::create_dir_all("target")?;
        fs::write(&file, serde_json::to_vec(profile)?)?;
        let output = Command::new("node").arg("oracle.mjs").arg(&file).output()?;
        fs::remove_file(file)?;
        if output.status.success() {
            return Ok(true);
        }
        let error = String::from_utf8(output.stderr)?;
        if !error.contains("ERR_ASSERTION") {
            return Err(error.into());
        }
        Ok(false)
    }

    #[test]
    fn distinguish_semantic_drift_before_authoring() -> Result<()> {
        let good = projection(SDL)?;
        assert!(oracle(&good)?);
        let changes = [
            SDL.replace("claims.assert", "claims.attach"),
            SDL.replace("name: \"supports\"", "name: \"swap\"")
                .replace("name: \"contradicts\"", "name: \"supports\"")
                .replace("name: \"swap\"", "name: \"contradicts\""),
            SDL.replace("ordered: true", "ordered: false"),
        ];
        for changed in changes {
            let bad = projection(&changed)?;
            assert_eq!(good["nodes"], bad["nodes"]);
            assert!(!oracle(&bad)?);
        }
        assert!(projection(&SDL.replace("effect: \"create\"", "effect: \"delete\"")).is_err());
        Ok(())
    }

    #[test]
    fn reproduce_missing_adapter() -> Result<()> {
        let profile = projection(SDL)?;
        let def = law(&profile, &sha(&serde_json::to_vec_pretty(&profile)?))?;
        let typed: LawpackAuthoringDefinition = serde_json::from_value(def)?;
        assert_eq!(typed.exports.effects.len(), 2);
        assert!(typed.target_adapters.is_empty());
        let Err(errors) = author_lawpack(&typed, &[]) else {
            return Err("unexpected runtime export without target binding".into());
        };
        assert!(
            matches!(errors.as_slice(),[failure] if failure.path=="manifest.targetAdapters"
            && matches!(&failure.cause,Some(LawpackAuthoringFailureCause::Lawpack(cause))
                if cause.kind==LawpackValidationFailureKind::RuntimeEffectWithoutTargetAdapter))
        );
        Ok(())
    }
}
