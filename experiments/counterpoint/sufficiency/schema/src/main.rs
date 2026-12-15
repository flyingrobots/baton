//! Compile the local Ambyte declarations. Reject unsupported Core shapes.
#![forbid(unsafe_code)]
use amblicit_syntax::{CompilerContext, CoreType, compile_to_core, parse_module};
use serde_json::{Map, Value, json};

fn main() -> Result<(), String> {
    let ast = parse_module(include_str!("../claims.amblicit")).map_err(|e| format!("{e:?}"))?;
    let core = compile_to_core(&ast, &CompilerContext::new()).map_err(|e| format!("{e:?}"))?;
    let mut types = Map::new();
    for (name, ty) in core.types {
        let definition = match ty {
            CoreType::Record { fields } => json!({"fields":fields}),
            CoreType::Variant { cases } => json!({"cases":cases}),
            _ => return Err(format!("unsupported claim type {name}")),
        };
        types.insert(name, definition);
    }
    println!("{}", Value::Object(types));
    Ok(())
}
