import Header from './components/Header';
import Form from './components/Form';
import Footer from './components/Footer';

function App() {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-red-600 to-red-800 p-8 flex flex-col justify-center items-center text-neutral-800">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-pattern"
      />
      <Header />
      <main className="relative z-10 w-full">
        <Form />
      </main>
      <Footer />
    </div>
  );
}

export default App;
