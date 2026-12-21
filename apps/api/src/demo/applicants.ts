// SYNTHETIC DEMONSTRATION CONTENT. Invented applicants for the invented listings in
// demo/opportunities.ts. Names are drawn from fixed lists, so the same listing
// always has the same applicants. Served only when DEMO_CONTENT is on (never in
// production). A few applicants are people from demo/directory.ts, so their
// public profiles open.
import {
  disciplineLabel,
  type ApplicantDetail,
  type ApplicantStage,
  type ApplicantSummary,
  type OpportunityDetail,
} from '@film/domain';
import { DEMO_PEOPLE } from './directory';

const FIRST = [
  'Ada', 'Bilal', 'Carys', 'Dev', 'Esi', 'Farid', 'Grace', 'Hugo', 'Imani', 'Jonah',
  'Kezia', 'Luca', 'Mei', 'Nico', 'Orla', 'Priya', 'Quinn', 'Rosa', 'Sami', 'Tess',
]; // prettier-ignore
const LAST = [
  'Abara', 'Bright', 'Castell', 'Duarte', 'Ellery', 'Fenn', 'Gallo', 'Hartwell', 'Iqbal', 'Joss',
  'Kader', 'Lowry', 'Marsh', 'Nwosu', 'Okoye', 'Pell', 'Quist', 'Rahim', 'Stroud', 'Tindall',
]; // prettier-ignore
const CITIES = ['London', 'Manchester', 'Birmingham', 'Glasgow', 'Cardiff', 'Leeds', 'Bristol'];
const LEVELS = ['Early-career', 'Working', 'Experienced'];

export interface ApplicantCounts {
  total: number;
  unreviewed: number;
  shortlisted: number;
}
type Reviewer = { name: string; role: ApplicantDetail['teamNotes'][number]['role'] };
type Generated = ApplicantSummary & { index: number };

const hash = (text: string) =>
  [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 400, 7);
const ago = (now: Date, hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();

function stageOf(index: number, counts: ApplicantCounts): ApplicantStage {
  if (index < counts.unreviewed) return 'new';
  if (index < counts.unreviewed + counts.shortlisted) return 'shortlisted';
  return (index - counts.unreviewed - counts.shortlisted) % 3 === 2 ? 'declined' : 'reviewed';
}

function notesFor(index: number, stage: ApplicantStage, reviewers: readonly Reviewer[], now: Date) {
  if (stage === 'new' || reviewers.length === 0) return [];
  const texts: Record<Exclude<ApplicantStage, 'new'>, string[]> = {
    reviewed: ['Meets the brief. Worth a second look once everything is in.'],
    shortlisted: [
      'Strong application; the material fits what we asked for.',
      'Agree. Let’s invite them to the next round.',
    ],
    declined: ['Not right for this one. Keep in mind for future listings.'],
  };
  return texts[stage].map((body, n) => {
    const reviewer = reviewers[(index + n) % reviewers.length]!;
    return {
      id: `note-${index + 1}-${n + 1}`,
      author: reviewer.name,
      role: reviewer.role,
      at: ago(now, 6 + index + n * 3),
      body,
    };
  });
}

/** Every applicant to a listing, newest first, in numbers that match the counts given. */
export function demoApplicants(
  listing: OpportunityDetail,
  counts: ApplicantCounts,
  reviewers: readonly Reviewer[],
  now: Date,
): Generated[] {
  const known = DEMO_PEOPLE.filter((person) =>
    person.disciplines.some((discipline) => listing.disciplines.includes(discipline)),
  ).slice(0, 2);
  const offset = hash(listing.id);
  const headline = listing.disciplines[0]
    ? disciplineLabel(listing.disciplines[0])
    : 'Creative professional';
  return Array.from({ length: counts.total }, (_, index) => {
    const stage = stageOf(index, counts);
    // Spread the known people through the list so they are not all in one stage.
    const person = index % 5 === 1 ? known[(index - 1) / 5] : undefined;
    const pick = (offset + index * 37) % 400;
    return {
      index,
      id: `apl-${index + 1}`,
      name: person?.name ?? `${FIRST[pick % 20]} ${LAST[Math.floor(pick / 20)]}`,
      headline: person?.headline ?? `${LEVELS[index % LEVELS.length]} ${headline.toLowerCase()}`,
      location: person?.location ?? CITIES[(offset + index) % CITIES.length]!,
      profileId: person?.id ?? null,
      stage,
      appliedAt: ago(now, 2 + index * 5),
      notes: notesFor(index, stage, reviewers, now).length,
    };
  });
}

/** What one applicant sent: only what the listing asked for, never anything else of theirs. */
export function demoApplication(
  listing: OpportunityDetail,
  applicant: Generated,
  reviewers: readonly Reviewer[],
  now: Date,
): Pick<ApplicantDetail, 'materials' | 'answers' | 'note' | 'rightsNotice' | 'teamNotes'> {
  const { index } = applicant;
  return {
    materials: listing.materials.map((material, n) => ({
      label: material.label,
      kind: material.kind,
      provided: material.required || (index + n) % 2 === 0,
      originalWork: material.originalWork,
    })),
    answers: listing.questions
      .filter((question) => question.required || index % 2 === 0)
      .map((question) => ({
        question: question.label,
        answer:
          question.type === 'yes_no'
            ? index % 4 === 3
              ? 'No'
              : 'Yes'
            : question.type === 'text'
              ? ['Yes, for the full period.', 'From the start date given.', 'Based nearby.'][
                  index % 3
                ]!
              : [
                  'I have done similar work on two recent productions and can share references. What drew me to this is the material itself.',
                  'This is close to the work I want to be doing. I would bring care, reliability and a clear way of working with a team.',
                ][index % 2]!,
      })),
    note:
      index % 3 === 0
        ? 'Thank you for considering my application. I am happy to send anything further.'
        : '',
    rightsNotice: listing.rightsNotice,
    teamNotes: notesFor(index, applicant.stage, reviewers, now),
  };
}
