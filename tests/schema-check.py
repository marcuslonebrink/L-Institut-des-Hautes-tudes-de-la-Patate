"""Independent JSON Schema meta-schema/fixture checks; requires jsonschema (test-only)."""
import json
from pathlib import Path
from copy import deepcopy
from jsonschema import Draft202012Validator, FormatChecker
root=Path(__file__).resolve().parents[1]
schema=json.loads((root/"content/schema/content-pack.v1.schema.json").read_text())
fixture=json.loads((root/"content/fixtures/contract-v1/pack.json").read_text())
Draft202012Validator.check_schema(schema)
v=Draft202012Validator(schema,format_checker=FormatChecker())
assert v.is_valid(fixture), list(v.iter_errors(fixture))
pilot=json.loads((root/"content/packs/gastronomy-core/pack.json").read_text())
assert v.is_valid(pilot), list(v.iter_errors(pilot))
candidate=json.loads((root/"content/candidates/gastronomy-core-0.2.0/pack.json").read_text())
assert v.is_valid(candidate), list(v.iter_errors(candidate))
stage5c=json.loads((root/"content/candidates/gastronomy-core-0.3.0/pack.json").read_text())
assert v.is_valid(stage5c), list(v.iter_errors(stage5c))
stage5e=json.loads((root/"content/candidates/gastronomy-core-0.4.0/pack.json").read_text())
assert v.is_valid(stage5e), list(v.iter_errors(stage5e))
stage5f=json.loads((root/"content/candidates/gastronomy-core-0.5.0/pack.json").read_text())
assert v.is_valid(stage5f), list(v.iter_errors(stage5f))
stage5f1=json.loads((root/"content/candidates/gastronomy-core-0.5.1/pack.json").read_text())
assert v.is_valid(stage5f1), list(v.iter_errors(stage5f1))
stage5f2=json.loads((root/"content/candidates/gastronomy-core-0.5.2/pack.json").read_text())
assert v.is_valid(stage5f2), list(v.iter_errors(stage5f2))
stage5g=json.loads((root/"content/candidates/gastronomy-core-0.6.0/pack.json").read_text())
assert v.is_valid(stage5g), list(v.iter_errors(stage5g))
stage5h=json.loads((root/"content/candidates/gastronomy-core-0.7.0/pack.json").read_text())
assert v.is_valid(stage5h), list(v.iter_errors(stage5h))
stage5i=json.loads((root/"content/candidates/gastronomy-core-0.8.0/pack.json").read_text())
assert v.is_valid(stage5i), list(v.iter_errors(stage5i))
stage5j=json.loads((root/"content/candidates/gastronomy-core-0.9.0/pack.json").read_text())
assert v.is_valid(stage5j), list(v.iter_errors(stage5j))
stage5k1=json.loads((root/"content/candidates/gastronomy-core-0.9.1/pack.json").read_text())
assert v.is_valid(stage5k1), list(v.iter_errors(stage5k1))
stage5k2=json.loads((root/"content/candidates/gastronomy-core-0.9.2/pack.json").read_text())
assert v.is_valid(stage5k2), list(v.iter_errors(stage5k2))
stage5k3=json.loads((root/"content/candidates/gastronomy-core-0.9.3/pack.json").read_text())
assert v.is_valid(stage5k3), list(v.iter_errors(stage5k3))
stage5k4=json.loads((root/"content/candidates/gastronomy-core-0.9.4/pack.json").read_text())
assert v.is_valid(stage5k4), list(v.iter_errors(stage5k4))
stage5k5=json.loads((root/"content/candidates/gastronomy-core-0.9.5/pack.json").read_text())
assert v.is_valid(stage5k5), list(v.iter_errors(stage5k5))
stage5k6=json.loads((root/"content/candidates/gastronomy-core-0.9.6/pack.json").read_text())
assert v.is_valid(stage5k6), list(v.iter_errors(stage5k6))
stage5k7=json.loads((root/"content/candidates/gastronomy-core-0.9.7/pack.json").read_text())
assert v.is_valid(stage5k7), list(v.iter_errors(stage5k7))
stage5k8=json.loads((root/"content/candidates/gastronomy-core-0.9.8/pack.json").read_text())
assert v.is_valid(stage5k8), list(v.iter_errors(stage5k8))
stage5k9=json.loads((root/"content/candidates/gastronomy-core-0.9.9/pack.json").read_text())
assert v.is_valid(stage5k9), list(v.iter_errors(stage5k9))
mutations=[
 lambda p:p["questions"][0]["options"].pop(),
 lambda p:p["questions"][0].pop("rationale"),
 lambda p:p.update(locale="en-US"),
 lambda p:p.update(schemaVersion=2),
 lambda p:p.update(publishDate="2026-02-30"),
 lambda p:p["concepts"][0].update(revision=0),
 lambda p:p["questions"][0].update(questionId="bad id"),
 lambda p:p.update(unexpected=True),
]
for mutate in mutations:
 p=deepcopy(fixture); mutate(p); assert not v.is_valid(p)
print(f"PASS: Draft 2020-12 meta-schema, pilot, all nineteen expansion/editorial candidates, fixture and {len(mutations)} invalid structural variants.")
