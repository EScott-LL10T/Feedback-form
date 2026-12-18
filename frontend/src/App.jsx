const FEEDBACK_API_URL =
  import.meta.env.VITE_FEEDBACK_API_URL ||
  'https://9nb7nivsgj.execute-api.eu-north-1.amazonaws.com/prod/submit';

function App() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
      <div className="max-w-lg w-full rounded-2xl bg-white p-8 shadow-md text-center space-y-3">
        <h1 className="text-3xl font-bold text-slate-800">Feedback Form</h1>
        <p className="text-slate-600">
          React and Tailwind CSS are ready. Start building your form here.
        </p>
        <p className="text-xs text-slate-400 break-all">
          API Endpoint: {FEEDBACK_API_URL}
        </p>
      </div>
    </main>
  );
}

export default App;
