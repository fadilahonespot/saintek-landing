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
import Testimonials from './Testimonials';
import Blog from './Blog';
import Partners from './Partners';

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
    'sections.testimonials': Testimonials,
    'sections.blog': Blog,
    'sections.partners': Partners,
};


interface RenderSectionsProps {
    sections: any[];
    globalData?: any;
}

export default function RenderSections({ sections, globalData }: RenderSectionsProps) {
    if (!sections || !Array.isArray(sections)) {
        console.warn('[RenderSections] No sections provided');
        return null;
    }

    return (
        <>
            {sections.map((section, index) => {
                const componentName = section.__component;

                if (section.isHidden) {
                    console.log(`[RenderSections] Skipping at index ${index} (isHidden=true): ${componentName}`);
                    return null;
                }

                const Component = sectionComponents[componentName];
                if (Component) {
                    if (process.env.NODE_ENV === 'development') {
                        console.log(`[RenderSections] Rendering at index ${index}: ${componentName}`, section);
                    }
                    return <Component key={`${componentName}-${index}`} data={section} globalData={globalData} />;
                }

                console.warn(`[RenderSections] UNKNOWN component at index ${index}: ${componentName}`);
                return null;
            })}
        </>
    );
}

