import Hero from './Hero';
import Features from './Features';
import CTA from './CTA';
import PMB from './PMB';
import Welcome from './Welcome';
import About from './About';
import Stats from './Stats';
import ProgramsList from './ProgramsList';
import News from './News';
import Gallery from './Gallery';
import Agenda from './Agenda';
import Achievements from './Achievements';
import Video from './Video';
import FAQ from './FAQ';
import Contact from './Contact';

const sectionComponents: Record<string, React.FC<any>> = {
    'sections.hero': Hero,
    'sections.features': Features,
    'sections.cta': CTA,
    'sections.pmb': PMB,
    'sections.welcome': Welcome,
    'sections.about': About,
    'sections.stats': Stats,
    'sections.programs-list': ProgramsList,
    'sections.news': News,
    'sections.gallery': Gallery,
    'sections.agenda': Agenda,
    'sections.achievements': Achievements,
    'sections.video': Video,
    'sections.faq': FAQ,
    'sections.contact': Contact,
};


interface RenderSectionsProps {
    sections: any[];
    globalData?: any;
}

export default function RenderSections({ sections, globalData }: RenderSectionsProps) {
    if (!sections || !Array.isArray(sections)) return null;

    return (
        <>
            {sections.map((section, index) => {
                const Component = sectionComponents[section.__component];
                if (Component) {
                    return <Component key={`${section.__component}-${index}`} data={section} globalData={globalData} />;
                }

                console.warn(`Unknown section component: ${section.__component}`);
                return null;
            })}
        </>
    );
}

