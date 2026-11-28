import schemaJson from '../../config/applicant-schema.v1.json';
import type { ApplicantSchema } from '../domain/types';

/**
 * The applicant input schema (FR-01). The review form is generated
 * from this file, so every visible field maps 1:1 to an entry here. Its shape
 * is checked by tests/schema/applicantSchema.test.ts.
 */
export const applicantSchema: ApplicantSchema = schemaJson as ApplicantSchema;
