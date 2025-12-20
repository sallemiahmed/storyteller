/**
 * Story Pack Validator
 *
 * Validates generated story JSON against the official schema
 * Ensures output correctness before writing to disk
 */

import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import * as fs from 'fs';
import * as path from 'path';
import { StoryPack } from './types';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export class StoryValidator {
  private ajv: Ajv2020;
  private schema: object;

  constructor() {
    // Use Ajv2020 to support JSON Schema draft 2020-12
    this.ajv = new Ajv2020({ allErrors: true, strict: false });
    addFormats(this.ajv);

    // Load the schema
    const schemaPath = path.join(__dirname, '..', 'schema', 'story.schema.json');
    this.schema = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
  }

  /**
   * Validate a story pack against the schema
   */
  public validate(story: StoryPack): ValidationResult {
    const validate = this.ajv.compile(this.schema);
    const valid = validate(story);

    if (valid) {
      return { valid: true, errors: [] };
    }

    const errors = (validate.errors || []).map(err => {
      const path = err.instancePath || 'root';
      return `${path}: ${err.message}`;
    });

    return { valid: false, errors };
  }

  /**
   * Additional semantic validation beyond schema
   */
  public validateSemantics(story: StoryPack): ValidationResult {
    const errors: string[] = [];

    // Check for at least one page
    if (story.pages.length === 0) {
      errors.push('Story must have at least one page');
    }

    // Check cover page exists and is first
    if (story.pages[0]?.type !== 'cover') {
      errors.push('First page should be a cover page');
    }

    // Check highlight pages have valid minutes
    for (const page of story.pages) {
      if (page.type === 'highlight') {
        if (page.minute < 0 || page.minute > 130) {
          errors.push(`Invalid minute ${page.minute} for highlight`);
        }
      }
    }

    // Check images exist
    for (const page of story.pages) {
      if ('image' in page && page.image) {
        const imagePath = path.join(__dirname, '..', page.image);
        if (!fs.existsSync(imagePath)) {
          errors.push(`Image not found: ${page.image}`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
