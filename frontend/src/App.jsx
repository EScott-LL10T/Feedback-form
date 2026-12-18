import { useState } from 'react';
import Header from './components/Header';
import Form from './components/Form';
import Submissions from './components/Submissions';
import Footer from './components/Footer';

function App() {
  const [activeView, setActiveView] = useState('form');
  const isViewingSubmissions = activeView === 'submissions';

  return (
    <div className="relative z-10 min-h-screen p-8 flex flex-col justify-center items-center">
      <Header
        title={isViewingSubmissions ? 'View Submissions' : 'Submit Feedback'}
      />
      <main className="w-full">
        {isViewingSubmissions ? (
          <Submissions onBack={() => setActiveView('form')} />
        ) : (
          <Form onViewSubmissions={() => setActiveView('submissions')} />
        )}
      </main>
      <Footer />
    </div>
  );
}

export default App;
