import { Link } from 'react-router-dom';
import DotFlower from './DotFlower';
import Footer from './Footer';
import Header from './Header';
import usePage from './usePage';
import '../src/App.css'

// Vercel rewrites every path to index.html, so any unmatched URL lands here
// rather than on a blank page.
function NotFound() {
    usePage('Not found | Michael Li');

    return (
        <div className="stage">
            <div className="page home">
                <Header />
                <main className="say">
                    <h1 className="say-hello">Nothing lives here.</h1>
                    <p className="say-now">
                        This page either moved or never existed. <Link to="/" className="word">Head back home</Link>.
                    </p>
                </main>
                <DotFlower />
                <Footer />
            </div>
        </div>
    );
}

export default NotFound;
