import { useRef, useState } from 'react';

const FEEDBACK_API_URL =
  import.meta.env.VITE_FEEDBACK_API_URL ||
  'https://9nb7nivsgj.execute-api.eu-north-1.amazonaws.com/prod/submit';

function Form() {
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

  return (
    <>
      <form
        id="feedbackForm"
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-[500px] mx-auto bg-white/95 backdrop-blur-md p-8 rounded-2xl shadow-2xl border border-white/20"
      >
        <h2 className="text-[28px] font-semibold mb-5 text-slate-700 text-center">
          Feedback Form
        </h2>

        <div className="space-y-3">
          <input
            type="text"
            id="name"
            placeholder="Your Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full p-3 border border-neutral-300/80 rounded-lg text-base bg-white/90 text-slate-800 transition focus:outline-none focus:border-[#9b3740] focus:ring-3 focus:ring-[#9b3740]/15"
          />

          <input
            type="email"
            id="email"
            placeholder="Your Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full p-3 border border-neutral-300/80 rounded-lg text-base bg-white/90 text-slate-800 transition focus:outline-none focus:border-[#9b3740] focus:ring-3 focus:ring-[#9b3740]/15"
          />

          <textarea
            id="message"
            rows={4}
            placeholder="Your Message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            className="w-full p-3 border border-neutral-300/80 rounded-lg text-base bg-white/90 text-slate-800 transition focus:outline-none focus:border-[#9b3740] focus:ring-3 focus:ring-[#9b3740]/15"
          />

          <input
            ref={fileInputRef}
            type="file"
            id="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full p-2.5 border border-neutral-300/80 rounded-lg text-sm bg-white/90 text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-[#9b3740]/10 file:text-[#7a2832] file:font-medium hover:file:bg-[#9b3740]/20 cursor-pointer"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full mt-4 py-3 px-5 rounded-lg text-base font-medium text-white bg-[linear-gradient(135deg,#9b3740_0%,#5c1c28_100%)] cursor-pointer transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#5c1c28]/40 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
        >
          {isSubmitting ? 'Submitting...' : 'Submit'}
        </button>
      </form>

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

            <button
              id="modalOkayButton"
              type="button"
              onClick={handleCloseModal}
              className="w-full py-3 px-5 rounded-lg text-base font-medium text-white bg-[linear-gradient(135deg,#9b3740_0%,#5c1c28_100%)] cursor-pointer transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#5c1c28]/40"
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default Form;
