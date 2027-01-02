import DotFlower from '../components/DotFlower';
import Footer from '../components/Footer';
import Header from '../components/Header';
import PeekStage from '../components/PeekStage';
import Say from '../components/Say';
import Word from '../components/Word';
import usePage from '../components/usePage';
import './App.css'

const thumb = (name: string) => `/assets/thumbs/${name}.webp`;

function App() {
    usePage('Michael Li');

    return (
        <PeekStage>
            <div className="page home">
                <Header />
                <main>
                    <Say as="h1" className="say-hello" shape="triangle">
                        Hey, I'm <Word peek="me" thumb={thumb('me')}>Michael</Word>.
                    </Say>

                    <Say className="say-now" shape="circle">
                        I'm studying <strong>CS</strong> (w/ Design + Math) at <strong>UPenn</strong>, and currently building products from 0→1 through{' '}
                        <Word to="https://eighteen.design" thumb="/assets/fourteen-logo.svg" thumbShape="logo">Eighteen</Word>.
                    </Say>
                    <Say className="say-now" shape="square">
                        You can find me <Word peek="climbing" thumb={thumb('climbing')}>falling off walls</Word>,{' '}
                        <Word peek="travel" thumb={thumb('travel')}>exploring new places</Word>,{' '}
                        <Word peek="movies" thumb={thumb('movies')} thumbShape="poster" to="/reviews">watching movies</Word>, and{' '}
                        <Word peek="learn">learning a lot</Word>!
                    </Say>

                    <div className="before">
                        <Say className="say-before" shape="triangle">
                            <strong>Previously,</strong> I developed software at <Word peek="robinhood" thumb={thumb('robinhood')}>Robinhood</Word>,{' '}
                            <Word peek="kensho" thumb={thumb('kensho')}>Kensho Technologies</Word>, <strong>Wealth.com</strong>, and <strong>Verizon</strong>, and interned abroad in{' '}
                            <Word peek="saigon" thumb={thumb('saigon')}>{'Ho\u00a0Chi\u00a0Minh City, Vietnam'}</Word>.
                        </Say>
                        <Say className="say-before" shape="circle">
                            I also managed logistics for <Word to="https://www.instagram.com/pennapps/?hl=en">PennApps</Word>, the nation's first student-run college hackathon, and directed{' '}
                            <Word to="https://www.instagram.com/codedaydc/">Codeday DC</Word> (3x), a hackathon for highschoolers in the DC area.
                        </Say>
                        <Say className="say-before" shape="square">
                            I practiced <Word to="https://www.google.com/search?q=Sanda+martial+arts">Sanda</Word> for 7-8 years; now I love watching UFC and MMA.
                        </Say>
                    </div>
                </main>
                <DotFlower />
                <Footer />
            </div>
        </PeekStage>
    );
}

export default App
