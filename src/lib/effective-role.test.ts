import { describe, expect, it } from 'vitest';
import { effectiveRole } from './effective-role';

const org = (role: 'ORG_OWNER' | 'ORG_ADMIN' | 'TEACHER' | 'LEARNER') => ({ id: 1, name: 'Alpha', role });

describe('effectiveRole', () => {
  it('uses the platform role in the marketplace', () => {
    expect(effectiveRole('student', null)).toBe('student');
    expect(effectiveRole('teacher', null)).toBe('teacher');
    expect(effectiveRole(undefined, null)).toBe('student');
  });

  it('gives org owners, admins and teachers the teaching area, even as platform students', () => {
    for (const role of ['ORG_OWNER', 'ORG_ADMIN', 'TEACHER'] as const) {
      expect(effectiveRole('student', org(role))).toBe('teacher');
    }
  });

  it('keeps org learners in the learner area, even if they teach in the marketplace', () => {
    expect(effectiveRole('teacher', org('LEARNER'))).toBe('student');
  });

  it('platform admins stay admins', () => {
    expect(effectiveRole('admin', org('LEARNER'))).toBe('admin');
  });
});
