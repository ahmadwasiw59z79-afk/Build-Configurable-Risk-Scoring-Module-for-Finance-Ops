import type { ScoreResult } from '../domain/types';
import { buildExportDocument } from './allowlist';

export function toJson(result: ScoreResult): string {
  return `${JSON.stringify(buildExportDocument(result), null, 2)}\n`;
}
