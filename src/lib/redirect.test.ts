import { describe, expect, it } from 'vitest';
import { homeFor, postLoginPath } from './redirect';

describe('postLoginPath (SEC-14)', () => {
  it('sends each role home when there is no remembered path', () => {
    expect(postLoginPath('student', undefined)).toBe('/student');
    expect(postLoginPath('teacher', null)).toBe('/teacher');
    expect(postLoginPath('admin', '')).toBe('/admin');
    expect(homeFor(undefined)).toBe('/student');
  });

  it('honours a remembered path inside the role’s own area', () => {
    expect(postLoginPath('student', '/student/courses')).toBe('/student/courses');
    expect(postLoginPath('teacher', '/teacher/courses/4/edit')).toBe('/teacher/courses/4/edit');
    expect(postLoginPath('student', '/learn/12')).toBe('/learn/12');
    expect(postLoginPath('teacher', '/courses/3')).toBe('/courses/3');
    expect(postLoginPath('student', '/invite')).toBe('/invite');
  });

  it('does not send a student into the teacher or admin area', () => {
    expect(postLoginPath('student', '/teacher')).toBe('/student');
    expect(postLoginPath('student', '/teacher/courses/new')).toBe('/student');
    expect(postLoginPath('student', '/admin')).toBe('/student');
    expect(postLoginPath('teacher', '/admin/applications')).toBe('/teacher');
  });

  it('lets admins return to any area', () => {
    expect(postLoginPath('admin', '/teacher/courses')).toBe('/teacher/courses');
    expect(postLoginPath('admin', '/admin/applications')).toBe('/admin/applications');
  });

  it('ignores prefix lookalikes', () => {
    expect(postLoginPath('student', '/studentfoo')).toBe('/student');
    expect(postLoginPath('student', '/learning-evil')).toBe('/student');
  });

  it.each(['https://evil.example', '//evil.example/student', '/\\evil.example', 'javascript:alert(1)', 'student'])(
    'never redirects off-site: %s',
    (from) => {
      expect(postLoginPath('student', from)).toBe('/student');
    }
  );
});
