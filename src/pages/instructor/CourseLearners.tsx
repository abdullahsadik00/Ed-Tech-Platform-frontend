import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Minus } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useCourseLearners, type CourseLearner } from '@/hooks/queries/use-courses';
import { ApiError } from '@/lib/api';

const relative = (iso: string | null) => {
  if (!iso) return 'Not started';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
};

function ProgressBar({ value }: { value: number }) {
  const tone = value >= 80 ? 'bg-emerald-500' : value >= 40 ? 'bg-amber-500' : 'bg-red-400';
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-24 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
        <div className={`h-full ${tone}`} style={{ width: `${value}%` }} />
      </div>
      <span className="w-10 text-right text-sm tabular-nums text-gray-700">{value}%</span>
    </div>
  );
}

/**
 * Who is enrolled in a course and which lessons each person finished: the view a
 * coaching-centre owner or teacher uses instead of asking students on WhatsApp.
 */
export default function CourseLearners() {
  const courseId = Number(useParams<{ id: string }>().id);
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useCourseLearners(courseId, page);
  const result = data?.data;

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !result) {
    const notAllowed = error instanceof ApiError && (error.status === 403 || error.status === 404);
    return (
      <div className="max-w-5xl mx-auto py-16 text-center text-gray-600" role="alert">
        {notAllowed ? 'You can only see learners of courses you manage.' : 'Couldn’t load the learners.'}{' '}
        {!notAllowed && (
          <button type="button" className="text-blue-600 underline" onClick={() => refetch()}>
            Try again
          </button>
        )}
        <div className="mt-3">
          <Link to="/teacher/courses" className="text-blue-600 hover:underline">Back to my courses</Link>
        </div>
      </div>
    );
  }

  const { course, lessons, learners, pagination } = result;
  const finishedBy = (lessonId: number) => learners.filter((l) => l.completedLessonIds.includes(lessonId)).length;
  const behind = learners.filter((l) => l.progress < 40).length;

  return (
    <div className="max-w-6xl mx-auto">
      <Link to={`/teacher/courses/${course.id}/edit`} className="text-xs text-gray-400 hover:text-gray-600 mb-1 block">
        ← Back to the course
      </Link>
      <h1 className="text-xl font-bold text-gray-900">Learners · {course.title}</h1>
      <p className="mt-1 text-sm text-gray-500">
        {pagination.total} enrolled · {lessons.length} lessons
        {learners.length > 0 && <> · {behind} below 40%</>}
      </p>

      {learners.length === 0 ? (
        <div className="mt-8 rounded-xl border-2 border-dashed border-gray-200 py-12 text-center text-gray-500">
          <p className="font-medium">Nobody is enrolled yet</p>
          <p className="mt-1 text-sm">Share the course with your students; their progress will show up here.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-gray-200 bg-white" data-testid="learners-table">
          <table className="min-w-full text-sm">
            <caption className="sr-only">Learners and the lessons each has finished</caption>
            <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
              <tr>
                <th scope="col" className="sticky left-0 bg-gray-50 px-4 py-3">Learner</th>
                <th scope="col" className="px-4 py-3">Progress</th>
                <th scope="col" className="px-4 py-3 whitespace-nowrap">Last active</th>
                {lessons.map((l, i) => (
                  <th key={l.id} scope="col" className="px-2 py-3 text-center" title={`${l.section}: ${l.title}`}>
                    <span aria-hidden="true">L{i + 1}</span>
                    <span className="sr-only">{l.title}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {learners.map((learner: CourseLearner) => (
                <tr key={learner.userId}>
                  <th scope="row" className="sticky left-0 bg-white px-4 py-3 text-left font-normal">
                    <div className="font-medium text-gray-900">{learner.name}</div>
                    {learner.email && <div className="text-xs text-gray-500">{learner.email}</div>}
                  </th>
                  <td className="px-4 py-3"><ProgressBar value={learner.progress} /></td>
                  <td className="px-4 py-3 whitespace-nowrap text-gray-600">{relative(learner.lastActivity)}</td>
                  {lessons.map((l) => {
                    const done = learner.completedLessonIds.includes(l.id);
                    return (
                      <td key={l.id} className="px-2 py-3 text-center">
                        {done ? (
                          <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label={`Finished ${l.title}`} />
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-gray-300" aria-label={`Not finished ${l.title}`} />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-50 text-xs text-gray-600">
              <tr>
                <th scope="row" className="sticky left-0 bg-gray-50 px-4 py-3 text-left font-medium">Finished by</th>
                <td className="px-4 py-3" colSpan={2} />
                {lessons.map((l) => (
                  <td key={l.id} className="px-2 py-3 text-center tabular-nums">
                    {finishedBy(l.id)}/{learners.length}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {lessons.length > 0 && learners.length > 0 && (
        <ol className="mt-4 grid gap-1 text-xs text-gray-500 sm:grid-cols-2 lg:grid-cols-3">
          {lessons.map((l, i) => (
            <li key={l.id}>
              <span className="font-medium text-gray-700">L{i + 1}</span> {l.title}
            </li>
          ))}
        </ol>
      )}

      {pagination.pages > 1 && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded border px-3 py-1 disabled:opacity-40">
            Previous
          </button>
          <span>Page {page} of {pagination.pages}</span>
          <button type="button" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-1 disabled:opacity-40">
            Next
          </button>
        </div>
      )}
    </div>
  );
}
