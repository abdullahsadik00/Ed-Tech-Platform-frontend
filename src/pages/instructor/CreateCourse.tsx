import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCreateCourse } from '@/hooks/queries/use-courses';
import type { Course } from '@/types/course';
import { CourseDetailsForm } from './CourseDetailsForm';
import { emptyCourseDetails, type CourseDetailsValues } from './course-details';

export default function CreateCourse() {
  const navigate = useNavigate();
  const { mutate: createCourse, isPending } = useCreateCourse();

  function onSubmit(values: CourseDetailsValues) {
    createCourse(values as Record<string, unknown>, {
      onSuccess: (response) => {
        const course = response.data as Course;
        toast.success('Course created! Now add your content.');
        navigate(`/teacher/courses/${course.id}/edit`);
      },
      onError: (err: Error) => {
        toast.error(err.message || 'Failed to create course.');
      },
    });
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="sm" onClick={() => navigate('/teacher/courses')}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          My Courses
        </Button>
        <h1 className="text-xl font-bold text-gray-900">Create a new course</h1>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <CourseDetailsForm
          defaultValues={emptyCourseDetails}
          onSubmit={onSubmit}
          isPending={isPending}
          submitLabel="Create course & add content →"
          pendingLabel="Creating..."
        />
      </div>
    </div>
  );
}
