// Type declarations for the generated standalone Ajv validator.
export interface StructuralError {
  instancePath: string;
  schemaPath: string;
  keyword: string;
  params: Record<string, unknown>;
  message?: string;
}
export interface StructuralValidator {
  (data: unknown): boolean;
  errors?: StructuralError[] | null;
}
export declare const validate: StructuralValidator;
export default validate;
