function Header({ title = 'Submit Feedback' }) {
  return (
    <header className="relative z-10 text-center mb-6">
      <h1 className="text-3xl font-bold text-white tracking-tight drop-shadow-sm">
        {title}
      </h1>
    </header>
  );
}

export default Header;
