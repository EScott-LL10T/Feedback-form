import { useRef, useState } from 'react';
import Button from './Button';
import Card from './Card';
import FormInput from './FormInput';

const FEEDBACK_API_URL =
  import.meta.env.VITE_FEEDBACK_API_URL ||
  'https://9nb7nivsgj.execute-api.eu-north-1.amazonaws.com/prod/submit';

function Form({ onViewSubmissions }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [file, setFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fileInputRef = useRef(null);

  const readFileAsBase64 = (selectedFile) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        resolve(result.split(',')[1] || null);
      };
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.readAsDataURL(selectedFile);
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const file_base64 = file ? await readFileAsBase64(file) : null;

      const res = await fetch(FEEDBACK_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message, file_base64 }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Submission failed. Please try again later.');
      }

      setModalMessage(data.message || 'Feedback submitted successfully!');
      setIsModalOpen(true);
    } catch {
      setModalMessage('Submission failed. Please try again later.');
      setIsModalOpen(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setName('');
    setEmail('');
    setMessage('');
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleViewSubmissions = () => {
    onViewSubmissions?.();
  };

  return (
    <>
      <Card as="form" id="feedbackForm" onSubmit={handleSubmit}>
        <h2 className="text-[28px] font-semibold mb-5 text-slate-700 text-center">
          Feedback Form
        </h2>

        <div className="space-y-3">
          <FormInput
            type="text"
            id="name"
            placeholder="Your Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <FormInput
            type="email"
            id="email"
            placeholder="Your Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <FormInput
            as="textarea"
            id="message"
            rows={4}
            placeholder="Your Message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="resize-none"
            required
          />

          <FormInput
            ref={fileInputRef}
            type="file"
            id="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit'}
          </Button>

          <Button
            id="viewSubmissions"
            type="button"
            onClick={handleViewSubmissions}
          >
            View Submissions
          </Button>
        </div>
      </Card>

      {isModalOpen && (
        <div
          id="myModal"
          role="dialog"
          aria-modal="true"
          onClick={handleCloseModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white/98 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 p-6"
          >
            <div className="flex justify-end">
              <button
                type="button"
                aria-label="Close modal"
                onClick={handleCloseModal}
                className="text-neutral-400 hover:text-black text-2xl font-bold leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            <p id="modalMessage" className="text-center text-slate-700 text-base my-4">
              {modalMessage}
            </p>

            <Button
              id="modalOkayButton"
              type="button"
              onClick={handleCloseModal}
            >
              Okay
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

export default Form;
