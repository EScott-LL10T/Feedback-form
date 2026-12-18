import './App.css';

const FEEDBACK_API_URL =
  import.meta.env.VITE_FEEDBACK_API_URL ||
  'https://9nb7nivsgj.execute-api.eu-north-1.amazonaws.com/prod/submit';

function App() {
  return (
    <main className="app">
      <h1>Feedback Form</h1>
      <p>React environment is ready. Start building your form here.</p>
      <small>API Endpoint: {FEEDBACK_API_URL}</small>
    </main>
  );
}

export default App;
