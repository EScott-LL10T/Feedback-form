import { useCallback, useEffect, useState } from 'react';
import Button from './Button';
import Card from './Card';

const DEFAULT_SUBMISSIONS_API_URL =
  'https://9nb7nivsgj.execute-api.eu-north-1.amazonaws.com/prod/submissions';

function resolveSubmissionsApiUrl() {
  const configured = (import.meta.env.VITE_SUBMISSIONS_API_URL || '').trim();
  if (!configured) return DEFAULT_SUBMISSIONS_API_URL;

  const candidate = /^https?:\/\//i.test(configured)
    ? configured
    : `https://${configured.replace(/^\/+/, '')}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // Fall back to default URL if the configured env var is malformed
  }

  return DEFAULT_SUBMISSIONS_API_URL;
}

const SUBMISSIONS_API_URL = resolveSubmissionsApiUrl();

function isValidUnexpiredPdfUrl(fileUrl, nowMs = Date.now()) {
  if (typeof fileUrl !== 'string') return false;

  const trimmed = fileUrl.trim();
  if (!trimmed || trimmed.toLowerCase() === 'none' || trimmed.toLowerCase() === 'null') {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    if (!parsed.pathname.toLowerCase().endsWith('.pdf')) {
      return false;
    }

    // AWS Signature Version 4 (default in eu-north-1): X-Amz-Date + X-Amz-Expires
    const amzDate = parsed.searchParams.get('X-Amz-Date');
    const amzExpires = parsed.searchParams.get('X-Amz-Expires');
    if (amzDate && amzExpires) {
      const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(amzDate);
      if (!match) return false;

      const [, year, month, day, hour, minute, second] = match.map(Number);
      const signedAtMs = Date.UTC(year, month - 1, day, hour, minute, second);
      const expiresInSeconds = Number(amzExpires);
      if (!Number.isFinite(expiresInSeconds) || expiresInSeconds <= 0) {
        return false;
      }

      return signedAtMs + expiresInSeconds * 1000 > nowMs;
    }

    // AWS Signature Version 2 fallback: Expires (Unix epoch seconds)
    const expiresParam = parsed.searchParams.get('Expires');
    if (expiresParam) {
      const expiresEpoch = Number(expiresParam);
      if (!Number.isFinite(expiresEpoch)) return false;
      return expiresEpoch * 1000 > nowMs;
    }

    return false;
  } catch {
    return false;
  }
}

function isValidSubmission(item, nowMs = Date.now()) {
  if (!item || typeof item !== 'object') return false;
  return isValidUnexpiredPdfUrl(item.file_url, nowMs);
}

function formatDate(timestamp) {
  if (!timestamp) return 'Unknown date';
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) return 'Unknown date';
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function Submissions({ onBack }) {
  const [submissions, setSubmissions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSubmissions = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');

    try {
      const res = await fetch(SUBMISSIONS_API_URL, {
        method: 'GET',
        signal,
      });

      const rawText = await res.text();
      let data;
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        const preview = rawText.slice(0, 120).replace(/\s+/g, ' ');
        throw new Error(
          `Expected JSON from ${SUBMISSIONS_API_URL} (HTTP ${res.status}), received: ${preview || 'empty response'}`
        );
      }

      // Support API Gateway responses even if Lambda Proxy Integration is disabled
      if (data && typeof data.body === 'string') {
        try {
          data = JSON.parse(data.body);
        } catch {
          throw new Error(
            `Unexpected response body from ${SUBMISSIONS_API_URL} (HTTP ${res.status}).`
          );
        }
      }

      if (!res.ok) {
        throw new Error(data.message || `Failed to load submissions (HTTP ${res.status}).`);
      }

      const rawItems = Array.isArray(data)
        ? data
        : Array.isArray(data.submissions)
          ? data.submissions
          : [];

      const nowMs = Date.now();
      const validItems = rawItems
        .filter((item) => isValidSubmission(item, nowMs))
        .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));

      setSubmissions(validItems);
      setCurrentIndex(0);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'Could not load submissions. Please try again.');
      setSubmissions([]);
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchSubmissions(controller.signal);
    return () => controller.abort();
  }, [fetchSubmissions]);

  const total = submissions.length;
  const current = submissions[currentIndex];
  const canCycle = !isLoading && total > 1;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  const metadataFields = current
    ? [
      { label: 'Submitted By', value: current.name || 'Anonymous' },
      { label: 'Date', value: formatDate(current.timestamp) },
      { label: 'Email', value: current.email || 'Not provided', fullWidth: true },
      ...(current.message
        ? [{ label: 'Message', value: current.message, fullWidth: true }]
        : []),
    ]
    : [];

  return (
    <Card as="section" maxWidth="max-w-[620px]">
      <div className="flex flex-col items-center gap-1.5 mb-5">
        <h2 className="text-[28px] font-semibold text-slate-700 text-center">
          Submitted PDFs
        </h2>
        <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-[#c4622d]/10 text-[#8f3b16]">
          {isLoading
            ? 'Loading PDFs...'
            : total > 0
              ? `PDF ${currentIndex + 1} of ${total}`
              : 'No active PDFs'}
        </span>
      </div>

      {
        isLoading ? (
          <div className="p-10 rounded-lg border border-neutral-300/80 bg-white/90 text-center text-slate-500" >
            Loading submitted PDFs...
          </div>
        ) : error ? (
          <div className="p-6 rounded-lg border border-red-200 bg-red-50/80 text-center space-y-3">
            <p className="text-red-700 text-sm font-medium">{error}</p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => fetchSubmissions()}
              className="max-w-[180px] mx-auto"
            >
              Try Again
            </Button>
          </div>
        ) : current ? (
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
                  <dd className="text-slate-700 font-medium break-words whitespace-pre-wrap">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="space-y-2">
              <iframe
                key={current.feedback_id || current.file_url}
                src={current.file_url}
                title={current.file_name || `Submission ${current.feedback_id}`}
                className="w-full h-[420px] rounded-lg border border-neutral-300/80 bg-white"
              />
              <div className="text-right">
                <a
                  href={current.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[#8f3b16] hover:text-[#c4622d] underline underline-offset-2"
                >
                  Open PDF in new tab
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 rounded-lg border border-neutral-300/80 bg-white/90 text-center text-slate-500">
            No valid, unexpired PDF submissions found.
          </div>
        )
      }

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
    </Card >
  );
}

export default Submissions;
