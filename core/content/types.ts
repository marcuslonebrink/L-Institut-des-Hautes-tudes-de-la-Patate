/** Data contract v1. JSON Schema is the canonical structural contract. */
export type ReviewStatus = "draft" | "in_review" | "approved";
export type VariantKind = "definition" | "mechanism" | "identification" | "visual-identification" | "application" | "cause-effect" | "terminology" | "culture" | "safety";
export type SourceKind = "official" | "academic" | "professional" | "other" | "synthetic";
export type MediaType = "image/png" | "image/jpeg" | "image/webp";
export type SafetyReview = { reviewedOn: string; sourceIds: string[]; notes: string };
export type Topic = { topicId: string; revision: number; title: string; parentTopicId?: string; requiresSafetyReview: boolean };
type Reviewed = { reviewStatus: ReviewStatus; reviewedOn?: string };
type SafetyTagged = { safetyCritical: boolean; safetyReview?: SafetyReview };
export type Concept = Reviewed & SafetyTagged & {
  conceptId: string; revision: number; topicIds: string[]; title: string; aliases: string[];
  originalTerms: { text: string; language: string }[]; learningObjective: string; explanation: string;
  prerequisiteIds: string[]; sourceIds: string[]; assetIds: string[];
};
export type Option = { optionId: string; text: string; misconceptionExplanation?: string };
export type Question = Reviewed & SafetyTagged & {
  questionId: string; revision: number; conceptId: string; variantKind: VariantKind;
  prompt: string; options: Option[]; correctOptionId: string; rationale: string;
  sourceIds: string[]; assetId?: string; shuffleAllowed: boolean;
};
export type Source = Reviewed & { sourceId: string; revision: number; title: string; publisher: string; editionOrDate: string; section: string; url?: string; kind: SourceKind };
export type Asset = {
  assetId: string; revision: number; path: string; sha256: string; mediaType: MediaType;
  neutralAltText: string; postAnswerDescription: string; origin: "original" | "generated" | "third-party" | "synthetic-test"; sourceUrl?: string;
  rights: { status: "pending" | "cleared"; basis: "owned" | "licensed" | "permission" | "public-domain" | "synthetic-test"; licenseOrPermission: string; attribution: string };
  verificationStatus: ReviewStatus; verifiedOn?: string;
};
export type RetiredIds = { topicIds: string[]; conceptIds: string[]; questionIds: string[]; sourceIds: string[]; assetIds: string[] };
export type ContentPack = {
  packId: string; schemaVersion: 1; contentVersion: string; locale: "sv-SE";
  purpose: "learning" | "fixture"; publicationStatus: "draft" | "approved"; publishDate?: string;
  topics: Topic[]; concepts: Concept[]; questions: Question[]; sources: Source[]; assets: Asset[]; retiredIds: RetiredIds;
};
export type ValidationMode = "draft" | "fixture" | "release";
/** JSON Pointer location; never a host path. */
export type Diagnostic = { severity: "error" | "warning"; code: string; path: string; message: string };
export type ValidationResult = { ok: boolean; diagnostics: Diagnostic[] };
export type ContentValidationResult = ValidationResult & { pack?: ContentPack };
export type AssetReader = (path: string) => Promise<Uint8Array | null>;
