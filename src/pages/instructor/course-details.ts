import { z } from 'zod';
import type { Course } from '@/types/course';

export const courseDetailsSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  shortDescription: z.string().optional(),
  thumbnail: z.string().url('Must be a valid image URL'),
  price: z.coerce.number<string | number>().min(0, 'Price must be 0 or more'),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']),
  language: z.string().min(1, 'Language is required'),
  duration: z.coerce.number<string | number>().min(1, 'Duration must be at least 1 minute'),
});

// Coerced fields (price, duration) accept strings from inputs and are numbers after parsing.
export type CourseDetailsInput = z.input<typeof courseDetailsSchema>;
export type CourseDetailsValues = z.output<typeof courseDetailsSchema>;

export const emptyCourseDetails: CourseDetailsValues = {
  title: '',
  description: '',
  shortDescription: '',
  thumbnail: '',
  price: 0,
  level: 'BEGINNER',
  language: 'English',
  duration: 0,
};

/** A course's editable details in form shape (the API sends price as a decimal string). */
export function courseToDetails(course: Course): CourseDetailsValues {
  return {
    title: course.title,
    description: course.description,
    shortDescription: course.shortDescription ?? '',
    thumbnail: course.thumbnail,
    price: Number(course.price),
    level: course.level,
    language: course.language,
    duration: course.duration,
  };
}
