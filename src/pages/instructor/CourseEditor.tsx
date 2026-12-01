import { useId, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Users,
  Pencil,
  ChevronDown,
  ChevronRight,
  Globe,
  Lock,
  Play,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useCourse,
  useCreateSection,
  useUpdateSection,
  useDeleteSection,
  useCreateSubSection,
  useUpdateSubSection,
  useDeleteSubSection,
  usePublishCourse,
  useUpdateCourse,
  useReorderSections,
  useReorderLessons,
} from '@/hooks/queries/use-courses';
import { changedFields } from '@/lib/changes';
import { moveItem } from '@/lib/reorder';
import type { ContentType, Course, Section, SubSection } from '@/types/course';
import { CourseDetailsForm } from './CourseDetailsForm';
import { courseToDetails, type CourseDetailsValues } from './course-details';

// Row actions stay visible on touch screens and whenever focus is inside the row,
// and fade in on hover on larger screens.
const rowAction =
  'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus-visible:opacity-100 transition-opacity';

interface MoveButtonsProps {
  label: string;
  onMove: (delta: -1 | 1) => void;
  canUp: boolean;
  canDown: boolean;
  disabled: boolean;
  size?: 'sm' | 'xs';
}

/** Up/down buttons for moving a section or lesson one place. */
function MoveButtons({ label, onMove, canUp, canDown, disabled, size = 'sm' }: MoveButtonsProps) {
  const icon = size === 'sm' ? 'h-3.5 w-3.5' : 'h-3 w-3';
  const cls = `p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent ${rowAction}`;
  return (
    <span className="flex items-center">
      <button type="button" className={cls} onClick={() => onMove(-1)} disabled={disabled || !canUp} aria-label={`Move ${label} up`}>
        <ArrowUp className={icon} />
      </button>
      <button type="button" className={cls} onClick={() => onMove(1)} disabled={disabled || !canDown} aria-label={`Move ${label} down`}>
        <ArrowDown className={icon} />
      </button>
    </span>
  );
}

interface SectionTitleFormProps {
  initial?: string;
  submitLabel: string;
  isPending: boolean;
  onSave: (title: string) => void;
  onCancel: () => void;
}

/** Title input for adding or renaming a section. Enter saves, Escape cancels. */
function SectionTitleForm({ initial = '', submitLabel, isPending, onSave, onCancel }: SectionTitleFormProps) {
  const [title, setTitle] = useState(initial);
  const save = () => {
    if (title.trim()) onSave(title.trim());
  };

  return (
    <div className="flex gap-2 flex-1">
      <Input
        autoFocus
        aria-label="Section title"
        placeholder="Section title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save();
          if (e.key === 'Escape') onCancel();
        }}
        className="text-sm"
      />
      <Button size="sm" onClick={save} disabled={isPending || !title.trim()}>
        {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : submitLabel}
      </Button>
      <Button size="sm" variant="ghost" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}

type LessonValues = {
  title: string;
  content: string;
  duration: number;
  type: ContentType;
  isFree: boolean;
};

const lessonValues = (ss: SubSection): LessonValues => ({
  title: ss.title,
  content: ss.content ?? '',
  duration: ss.duration,
  type: ss.type,
  isFree: ss.isFree,
});

interface LessonFormProps {
  initial?: LessonValues;
  submitLabel: string;
  isPending: boolean;
  onSubmit: (values: LessonValues) => void;
  onCancel: () => void;
}

/** Lesson fields, for adding a lesson or editing one in place. */
function LessonForm({ initial, submitLabel, isPending, onSubmit, onCancel }: LessonFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [duration, setDuration] = useState(initial ? String(initial.duration) : '');
  const [type, setType] = useState<ContentType>(initial?.type ?? 'VIDEO');
  const [isFree, setIsFree] = useState(initial?.isFree ?? false);
  const freeId = useId();
  const valid = !!title.trim() && !!content.trim() && Number(duration) > 0;

  function save() {
    if (!valid) return;
    onSubmit({ title: title.trim(), content: content.trim(), duration: Number(duration), type, isFree });
  }

  const typeButton = (value: 'VIDEO' | 'DOCUMENT', label: string) => (
    <button
      type="button"
      aria-pressed={type === value}
      onClick={() => setType(value)}
      className={`flex-1 text-xs py-1.5 rounded-md border transition-colors ${
        type === value
          ? 'bg-blue-600 text-white border-blue-600'
          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-100'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="mt-2 p-3 bg-gray-50 rounded-lg space-y-2 border border-gray-200">
      <div className="flex gap-1">
        {typeButton('VIDEO', 'Video')}
        {typeButton('DOCUMENT', 'Document')}
      </div>
      <Input
        autoFocus
        aria-label="Lesson title"
        placeholder="Lesson title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="text-sm"
      />
      <Input
        aria-label={type === 'DOCUMENT' ? 'Document URL' : 'Video URL'}
        placeholder={
          type === 'DOCUMENT'
            ? 'Document URL (link to PDF, doc, or article)'
            : 'Video URL (YouTube link or direct video URL)'
        }
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="text-sm"
      />
      <div className="flex items-center gap-2">
        <Checkbox
          id={freeId}
          checked={isFree}
          onCheckedChange={(v) => setIsFree(v === true)}
        />
        <Label htmlFor={freeId} className="text-xs font-normal text-gray-600">
          Free preview (anyone can watch this lesson without enrolling)
        </Label>
      </div>
      <div className="flex gap-2">
        <Input
          type="number"
          min="1"
          aria-label="Duration in minutes"
          placeholder="Duration (minutes)"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          className="text-sm"
        />
        <Button size="sm" onClick={save} disabled={isPending || !valid}>
          {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : submitLabel}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

interface SectionItemProps {
  section: Section;
  courseId: number;
  /** Move this section up (-1) or down (+1) among the course's sections. */
  onMove: (delta: -1 | 1) => void;
  canUp: boolean;
  canDown: boolean;
  moving: boolean;
}

function SectionItem({ section, courseId, onMove, canUp, canDown, moving }: SectionItemProps) {
  const [expanded, setExpanded] = useState(true);
  const [renaming, setRenaming] = useState(false);
  const [addingLesson, setAddingLesson] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<number | null>(null);
  const { mutate: updateSection, isPending: savingTitle } = useUpdateSection();
  const { mutate: deleteSection, isPending: deleting } = useDeleteSection();
  const { mutate: createSubSection, isPending: addingPending } = useCreateSubSection();
  const { mutate: updateSubSection, isPending: lessonSaving } = useUpdateSubSection();
  const { mutate: deleteSubSection } = useDeleteSubSection();
  const { mutate: reorderLessons, isPending: movingLesson } = useReorderLessons();
  const onError = (err: Error) => toast.error(err.message);

  function handleMoveLesson(index: number, delta: -1 | 1) {
    const ids = moveItem(section.subSections.map((l) => l.id), index, delta);
    if (ids) reorderLessons({ sectionId: section.id, courseId, ids }, { onError });
  }

  function handleRename(title: string) {
    if (title === section.title) return setRenaming(false);
    updateSection(
      { sectionId: section.id, courseId, data: { title } },
      {
        onSuccess: () => {
          toast.success('Section renamed');
          setRenaming(false);
        },
        onError,
      }
    );
  }

  function handleDeleteSection() {
    if (!confirm(`Delete section "${section.title}" and all its lessons?`)) return;
    deleteSection(
      { sectionId: section.id, courseId },
      { onSuccess: () => toast.success('Section deleted'), onError }
    );
  }

  function handleAddLesson(values: LessonValues) {
    // New lessons go after the existing ones (BUG-01).
    createSubSection(
      { sectionId: section.id, courseId, data: { ...values, order: section.subSections.length } },
      {
        onSuccess: () => {
          toast.success('Lesson added');
          setAddingLesson(false);
        },
        onError,
      }
    );
  }

  function handleEditLesson(ss: SubSection, values: LessonValues) {
    const data = changedFields(lessonValues(ss), values);
    if (Object.keys(data).length === 0) return setEditingLessonId(null);
    updateSubSection(
      { subSectionId: ss.id, courseId, data },
      {
        onSuccess: () => {
          toast.success('Lesson updated');
          setEditingLessonId(null);
        },
        onError,
      }
    );
  }

  function handleDeleteSubSection(subId: number, title: string) {
    if (!confirm(`Delete lesson "${title}"?`)) return;
    deleteSubSection(
      { subSectionId: subId, courseId },
      { onSuccess: () => toast.success('Lesson deleted'), onError }
    );
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden" data-testid="section">
      <div className="flex items-center gap-2 px-4 py-3 bg-white group">
        {renaming ? (
          <SectionTitleForm
            initial={section.title}
            submitLabel="Save"
            isPending={savingTitle}
            onSave={handleRename}
            onCancel={() => setRenaming(false)}
          />
        ) : (
          <>
            <button
              onClick={() => setExpanded((e) => !e)}
              aria-expanded={expanded}
              className="flex items-center gap-2 flex-1 text-left min-w-0"
            >
              {expanded ? (
                <ChevronDown className="h-4 w-4 text-gray-400 flex-shrink-0" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
              )}
              <span className="font-medium text-sm text-gray-900 truncate">{section.title}</span>
              <span className="text-xs text-gray-400 flex-shrink-0">
                {section.subSections.length} lesson{section.subSections.length !== 1 ? 's' : ''}
              </span>
            </button>
            <MoveButtons
              label={`section ${section.title}`}
              onMove={onMove}
              canUp={canUp}
              canDown={canDown}
              disabled={moving}
            />
            <Button
              variant="ghost"
              size="sm"
              className={`h-7 px-2 text-gray-500 ${rowAction}`}
              onClick={() => setRenaming(true)}
              aria-label={`Rename section ${section.title}`}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-red-500 hover:text-red-600 hover:bg-red-50 h-7 px-2"
              onClick={handleDeleteSection}
              disabled={deleting}
              aria-label={`Delete section ${section.title}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </>
        )}
      </div>

      {expanded && (
        <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 space-y-1">
          {section.subSections.length === 0 && !addingLesson && (
            <p className="text-xs text-gray-400 py-1">No lessons yet.</p>
          )}
          {section.subSections.map((ss, index) =>
            editingLessonId === ss.id ? (
              <LessonForm
                key={ss.id}
                initial={lessonValues(ss)}
                submitLabel="Save"
                isPending={lessonSaving}
                onSubmit={(values) => handleEditLesson(ss, values)}
                onCancel={() => setEditingLessonId(null)}
              />
            ) : (
              <div
                key={ss.id}
                data-testid="lesson"
                className="flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-white group"
              >
                <Play className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <span className="flex-1 text-sm text-gray-700 truncate">{ss.title}</span>
                <span className="text-xs text-gray-400">{ss.duration}m</span>
                <MoveButtons
                  label={`lesson ${ss.title}`}
                  onMove={(delta) => handleMoveLesson(index, delta)}
                  canUp={index > 0}
                  canDown={index < section.subSections.length - 1}
                  disabled={movingLesson}
                  size="xs"
                />
                {ss.isFree ? (
                  <Globe className="h-3 w-3 text-blue-500" aria-label="Free preview" />
                ) : (
                  <Lock className="h-3 w-3 text-gray-300" aria-label="Enrolled learners only" />
                )}
                <button
                  onClick={() => setEditingLessonId(ss.id)}
                  aria-label={`Edit lesson ${ss.title}`}
                  className={`text-gray-400 hover:text-gray-700 ${rowAction}`}
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  onClick={() => handleDeleteSubSection(ss.id, ss.title)}
                  aria-label={`Delete lesson ${ss.title}`}
                  className={`text-red-400 hover:text-red-600 ${rowAction}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )
          )}

          {addingLesson ? (
            <LessonForm
              submitLabel="Add lesson"
              isPending={addingPending}
              onSubmit={handleAddLesson}
              onCancel={() => setAddingLesson(false)}
            />
          ) : (
            <button
              onClick={() => setAddingLesson(true)}
              className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 mt-1"
            >
              <Plus className="h-3.5 w-3.5" />
              Add lesson
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function CourseDetailsPanel({ course, onDone }: { course: Course; onDone: () => void }) {
  const { mutate: updateCourse, isPending } = useUpdateCourse(course.id);
  const initial = courseToDetails(course);

  function save(values: CourseDetailsValues) {
    const data = changedFields(initial, values);
    if (Object.keys(data).length === 0) return onDone();
    updateCourse(data, {
      onSuccess: () => {
        toast.success('Course details saved');
        onDone();
      },
      onError: (err: Error) => toast.error(err.message || 'Could not save the course.'),
    });
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">Course details</h2>
      <CourseDetailsForm
        defaultValues={initial}
        onSubmit={save}
        isPending={isPending}
        submitLabel="Save details"
        pendingLabel="Saving..."
        onCancel={onDone}
      />
    </div>
  );
}

export default function CourseEditor() {
  const { id } = useParams<{ id: string }>();
  const courseId = Number(id);
  const [addingSection, setAddingSection] = useState(false);
  const [editingDetails, setEditingDetails] = useState(false);

  const { data: courseData, isLoading } = useCourse(courseId);
  const { mutate: publishCourse, isPending: publishing } = usePublishCourse();
  const { mutate: createSection, isPending: creatingSection } = useCreateSection();
  const { mutate: reorderSections, isPending: movingSection } = useReorderSections();

  const course = courseData?.data;
  const sections = course?.sections ?? [];
  const hasContent = sections.some((s) => s.subSections.length > 0);

  function handlePublish() {
    publishCourse(courseId, {
      onSuccess: (res) => {
        const updated = res.data;
        toast.success(updated.published ? 'Course published!' : 'Course unpublished.');
      },
      onError: (err: Error) => toast.error(err.message),
    });
  }

  function handleMoveSection(index: number, delta: -1 | 1) {
    const ids = moveItem(sections.map((s) => s.id), index, delta);
    if (ids) reorderSections({ courseId, ids }, { onError: (err: Error) => toast.error(err.message) });
  }

  function handleAddSection(title: string) {
    // New sections go after the existing ones (BUG-01).
    createSection(
      { courseId, data: { title, order: sections.length, duration: 0 } },
      {
        onSuccess: () => {
          toast.success('Section added');
          setAddingSection(false);
        },
        onError: (err: Error) => toast.error(err.message),
      }
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="text-center py-20 text-gray-500">
        Course not found.{' '}
        <Link to="/teacher/courses" className="text-blue-600 hover:underline">
          Back to my courses
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-6">
        <div className="min-w-0">
          <Link to="/teacher/courses" className="text-xs text-gray-400 hover:text-gray-600 mb-1 block">
            ← My courses
          </Link>
          <h1 className="text-xl font-bold text-gray-900 line-clamp-1">{course.title}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge
              variant={course.published ? 'default' : 'secondary'}
              className={course.published ? 'bg-emerald-600' : ''}
            >
              {course.published ? 'Published' : 'Draft'}
            </Badge>
            <span className="text-xs text-gray-400">
              {sections.length} section{sections.length !== 1 ? 's' : ''} ·{' '}
              {sections.reduce((a, s) => a + s.subSections.length, 0)} lessons
            </span>
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button size="sm" variant="outline" asChild>
            <Link to={`/teacher/courses/${courseId}/learners`}>
              <Users className="h-3.5 w-3.5 mr-1" />
              Learners
            </Link>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setEditingDetails((v) => !v)}
            aria-expanded={editingDetails}
          >
            <Pencil className="h-3.5 w-3.5 mr-1" />
            Edit details
          </Button>
          <Button
            size="sm"
            variant={course.published ? 'outline' : 'default'}
            disabled={!hasContent || publishing}
            onClick={handlePublish}
            title={!hasContent ? 'Add at least one lesson before publishing' : undefined}
          >
            {publishing ? 'Saving...' : course.published ? 'Unpublish' : 'Publish course'}
          </Button>
        </div>
      </div>

      {editingDetails && <CourseDetailsPanel course={course} onDone={() => setEditingDetails(false)} />}

      {!hasContent && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 mb-5 text-sm text-amber-800">
          Add at least one lesson before you can publish this course.
        </div>
      )}

      {/* Sections list */}
      <div className="space-y-3">
        {sections.length === 0 && !addingSection && (
          <div className="text-center py-10 border-2 border-dashed border-gray-200 rounded-xl text-gray-400">
            <p className="font-medium">No sections yet</p>
            <p className="text-sm mt-1">Add your first section to start building the curriculum</p>
          </div>
        )}

        {sections.map((section, index) => (
          <SectionItem
            key={section.id}
            section={section}
            courseId={courseId}
            onMove={(delta) => handleMoveSection(index, delta)}
            canUp={index > 0}
            canDown={index < sections.length - 1}
            moving={movingSection}
          />
        ))}

        {addingSection ? (
          <div className="border border-gray-200 rounded-lg p-4 bg-white">
            <SectionTitleForm
              submitLabel="Save"
              isPending={creatingSection}
              onSave={handleAddSection}
              onCancel={() => setAddingSection(false)}
            />
          </div>
        ) : (
          <button
            onClick={() => setAddingSection(true)}
            className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-gray-200 rounded-lg py-3 text-sm text-gray-500 hover:border-blue-300 hover:text-blue-600 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add section
          </button>
        )}
      </div>
    </div>
  );
}
