import React, { useState, Suspense, lazy } from 'react';
import { MotionConfig } from 'framer-motion';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Projects from './components/Projects';
import About from './components/About';
import LifeSnapshots from './components/LifeSnapshots';
import Contact from './components/Contact';
import { Project } from './types';

// Lazy load CaseStudy for code splitting
const CaseStudy = lazy(() => import('./components/CaseStudy'));

type ViewState = 'home' | 'case-study';

function App() {
  const [view, setView] = useState<ViewState>('home');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // Handle switching to a specific project
  const handleCaseStudyClick = (project: Project) => {
    setSelectedProject(project);
    setView('case-study');
  };

  // Handle navigation from Navbar
  const handleNavigation = (href: string) => {
    if (view === 'case-study') {
      setView('home');
      setSelectedProject(null);
      // Wait for re-render before scrolling
      setTimeout(() => {
        const element = document.querySelector(href);
        element?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const element = document.querySelector(href);
      element?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleBackToHome = () => {
    setView('home');
    setSelectedProject(null);
    window.scrollTo(0, 0);
  };

  return (
    // Respect the OS "reduce motion" setting for every Framer Motion animation.
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen text-primary selection:bg-white selection:text-black relative overflow-x-hidden">

        <Navbar onNavigate={handleNavigation} isHome={view === 'home'} />

        {view === 'home' ? (
          <main className="relative z-10">
            <Hero />
            <Projects onCaseStudyClick={handleCaseStudyClick} />
            <About />
            <LifeSnapshots />
          </main>
        ) : (
          selectedProject && (
            <Suspense fallback={
              <div className="min-h-screen flex items-center justify-center">
                <div className="text-secondary">Loading...</div>
              </div>
            }>
              <CaseStudy
                project={selectedProject}
                onBack={handleBackToHome}
              />
            </Suspense>
          )
        )}

        {view === 'home' && <Contact />}
      </div>
    </MotionConfig>
  );
}

export default App;