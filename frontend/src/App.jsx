import Header from './components/Header';
import Form from './components/Form';
import Footer from './components/Footer';

function App() {
  return (
    <div className="relative z-10 min-h-screen p-8 flex flex-col justify-center items-center">
      <Header />
      <main className="w-full">
        <Form />
      </main>
      <Footer />
    </div>
  );
}

export default App;
