import type {StudyScope} from "./store.ts";

// Fixed reviewed release, NOT a broad version range. Both the native CAS
// and reference adapter accept this transition only with the reviewed pin.
export const LEGACY_VERSIONS=Object.freeze(["0.1.1","0.2.0","0.3.0"] as const);
export const TARGET_VERSION="0.9.9";
export const REVIEWED_MANIFEST_SHA256="0d39f2d730cd869daf3bbdae1d9baa3ed9b95dd1c2f6facee3983fb2c31d526f";
export const REVISION_SCOPE=Object.freeze({packId:"pack.gastronomy-core",contentVersion:TARGET_VERSION});
export const isRevisionTarget=(scope:StudyScope)=>scope.packId===REVISION_SCOPE.packId&&scope.contentVersion===TARGET_VERSION;
export const isRevisionSource=(scope:StudyScope)=>scope.packId===REVISION_SCOPE.packId&&LEGACY_VERSIONS.some(v=>scope.contentVersion===v);
export const revisionUpgradeAllowed=(from:StudyScope,to:StudyScope)=>isRevisionSource(from)&&isRevisionTarget(to);
