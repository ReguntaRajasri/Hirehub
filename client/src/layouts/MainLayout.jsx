import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';

export default function MainLayout() {
  return (
    <>
      <Navbar />
      <main className="container page"><Outlet /></main>
      <footer className="footer"><div className="container">HireHub · MERN job portal built for the Frigga Cloud Labs assessment</div></footer>
    </>
  );
}
