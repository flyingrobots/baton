//! Check retained declarations in memory. No provider or graph execution.
#![forbid(unsafe_code)]
use amblicit_syntax::{LawpackArtifactKind, LawpackAuthoringDefinition, author_lawpack};
use serde_json::Value;
use std::fs;
use std::path::Path;

type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;

fn compare(case: &str, stem: &str, program: &str) -> Result<()> {
    let root = Path::new("../../../../echo-claims-0003/crates/warp-core/tests/fixtures")
        .join(format!("edict-effect-{case}"));
    let document: Value =
        serde_json::from_slice(&fs::read(root.join("source/edict.lawpack.json"))?)?;
    let definition: LawpackAuthoringDefinition =
        serde_json::from_value(document["lawpack"].clone())?;
    let bundle = author_lawpack(&definition, &[]).map_err(|errors| format!("{errors:?}"))?;
    let manifest = bundle
        .artifact(LawpackArtifactKind::Manifest)
        .ok_or("manifest absent")?;
    let adapter = bundle
        .artifact(LawpackArtifactKind::Adapter)
        .ok_or("adapter absent")?;
    let config = bundle
        .artifacts()
        .iter()
        .find(|a| a.path() == "echo-operation-configuration.cbor")
        .ok_or("configuration absent")?;
    let source = fs::read_to_string(root.join(format!("source/{program}.edict")))?;
    assert!(source.contains(&format!(
        "use lawpack {}@1 digest \"{}\"",
        definition.id,
        manifest.digest()
    )));
    for (name, artifact) in [
        ("lawpack", manifest),
        ("adapter", adapter),
        ("configuration", config),
    ] {
        use std::fmt::Write;
        let mut hex = String::new();
        for byte in artifact.bytes() {
            write!(hex, "{byte:02x}")?;
        }
        let retained = fs::read_to_string(root.join(format!("{stem}-{name}.hex")))?;
        assert!(hex == retained.trim(), "{case} {name} differs");
    }
    Ok(())
}

#[test]
fn mutations() -> Result<()> {
    compare("mutations", "write", "WriteGraph")
}
#[test]
fn links() -> Result<()> {
    compare("graph-read", "link", "FollowLink")
}
#[test]
fn facts() -> Result<()> {
    compare("step", "read", "ReadFact")
}
