import { useState } from 'react';
import Button from './Button';
import Card from './Card';

const DUMMY_SUBMISSIONS = [
  {
    feedback_id: 'dummy-001',
    name: 'Alex Morgan',
    email: 'alex.morgan@example.com',
    message: 'Attached is the Q4 design review feedback PDF with annotated screenshots.',
    file_name: 'q4-design-feedback.pdf',
    file_url: null,
    timestamp: '2026-12-16T10:15:00Z',
  },
  {
    feedback_id: 'dummy-002',
    name: 'Jamie Patel',
    email: 'jamie.patel@example.com',
    message: 'Here are the accessibility audit notes and suggested improvements.',
    file_name: 'accessibility-audit-notes.pdf',
    file_url: null,
    timestamp: '2026-12-17T14:42:00Z',
  },
  {
    feedback_id: 'dummy-003',
    name: 'Samira Chen',
    email: 'samira.chen@example.com',
    message: 'Summary of user testing feedback collected from the latest release.',
    file_name: 'user-testing-summary.pdf',
    file_url: null,
    timestamp: '2026-12-18T09:30:00Z',
  },
];

function formatDate(timestamp) {
  if (!timestamp) return 'Unknown date';
  return new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function Submissions({ onBack }) {
  const [submissions] = useState(DUMMY_SUBMISSIONS);
  const [currentIndex, setCurrentIndex] = useState(0);

  const total = submissions.length;
  const current = submissions[currentIndex];
  const canCycle = total > 1;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  const metadataFields = current
    ? [
      { label: 'Submitted By', value: current.name },
      { label: 'Date', value: formatDate(current.timestamp) },
      { label: 'Email', value: current.email, fullWidth: true },
    ]
    : [];

  return (
    <Card as="section" maxWidth="max-w-[620px]">
      <div className="flex flex-col items-center gap-1.5 mb-5">
        <h2 className="text-[28px] font-semibold text-slate-700 text-center">
          Submitted PDFs
        </h2>
        <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-[#c4622d]/10 text-[#8f3b16]">
          {total > 0 ? `PDF ${currentIndex + 1} of ${total}` : 'No PDFs yet'}
        </span>
      </div>

      {current ? (
        <div className="space-y-4">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-lg border border-neutral-300/80 bg-white/90 text-sm">
                  {metadataFields.map(({ label, value, fullWidth }) => (
                    <div
                      key={label}
                      className={`min-w-0 ${fullWidth ? 'sm:col-span-2' : ''}`.trim()}
                    >
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        {label}
                      </dt>
                        <dd className="text-slate-700 font-medium break-words">
                          {value}
                        </dd>
                    </div>
                  ))}
                </dl>

                {current.file_url ? (
                  <iframe
                    src={current.file_url}
                    title={current.file_name || `Submission ${current.feedback_id}`}
                    className="w-full h-[360px] rounded-lg border border-neutral-300/80 bg-white"
                  />
                ) : (
                  <div className="w-full min-h-[280px] rounded-lg border border-dashed border-[#c4622d]/35 bg-[#c4622d]/[0.04] p-6 flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-14 mb-3 rounded-lg bg-[#c4622d]/15 text-[#8f3b16] flex items-center justify-center font-bold text-sm tracking-wide">
                      PDF
                    </div>
                    <p className="text-slate-800 font-semibold text-base">
                      {current.file_name || `${current.feedback_id}.pdf`}
                    </p>
                    <p className="text-slate-600 text-sm mt-2 max-w-md">
                      {current.message}
                    </p>
                    <span className="mt-4 inline-block px-3 py-1 rounded-md text-xs font-medium bg-white/90 border border-neutral-200 text-slate-500">
                      Dummy PDF preview &mdash; live DynamoDB &amp; S3 PDFs coming next
                    </span>
                  </div>
                )}
              </div>
            ) : (
            <div className="p-8 rounded-lg border border-neutral-300/80 bg-white/90 text-center text-slate-500">
              No PDF submissions found.
            </div>
      )}

            <div className="grid grid-cols-2 gap-3 mt-5">
              <Button
                id="prevSubmission"
                type="button"
                onClick={handlePrev}
                disabled={!canCycle}
              >
                Previous
              </Button>

              <Button
                id="nextSubmission"
                type="button"
                onClick={handleNext}
                disabled={!canCycle}
              >
                Next
              </Button>
            </div>

            <Button
              id="backToSubmission"
              type="button"
              variant="secondary"
              onClick={onBack}
              className="mt-3"
            >
              Back to Submission
            </Button>
          </Card>
          );
}

          export default Submissions;
