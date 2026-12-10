import React, { useState, useRef, useEffect, memo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, Watch, X, MapPin, Camera } from 'lucide-react';
import { Project, WatchStory } from '../types';
import { projects } from '../data/projects';

interface ProjectsProps {
  onCaseStudyClick: (project: Project) => void;
}

// --- Components ---

const WatchDrawer: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  watches: WatchStory[] | undefined;
  year: string;
}> = ({ isOpen, onClose, watches, year }) => {
  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Use a portal to render outside the current stacking context (so it's above the Navbar)
  return createPortal(
    <AnimatePresence>
      {isOpen && watches && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[90]"
          />

          {/* Drawer Container */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 right-0 z-[100] w-full md:w-[600px] bg-[#0f0f0f] border-l border-white/10 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header / Close Button Area - Fixed at top */}
            <div className="absolute top-0 right-0 z-50 p-6 md:p-8">
              <button
                onClick={onClose}
                className="flex items-center justify-center p-3 bg-white/10 hover:bg-white text-white hover:text-black border border-white/20 transition-all duration-300 rounded-full shadow-lg group"
                aria-label="Close"
              >
                <X size={24} className="group-hover:rotate-90 transition-transform duration-300" />
              </button>
            </div>

            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto w-full">
              <div className="px-8 md:px-12 pb-12 pt-6 md:pt-8"> {/* Adjusted padding to align with close button */}
                <div className="mb-12">
                  <span className="block text-secondary text-xs uppercase tracking-widest mb-4 mt-4"> {/* mt-4 to align with button center */}
                    Timepiece Collection
                  </span>
                  <h2 className="font-serif text-4xl md:text-5xl text-white font-bold tracking-tight">
                    {year}
                  </h2>
                </div>

                <div className="space-y-20">
                  {watches.map((watch, idx) => (
                    <div key={idx} className="group">
                      {/* Header */}
                      <div className="flex flex-col gap-2 mb-6">
                        <h3 className="text-2xl text-white font-medium">{watch.brand}</h3>
                        <p className="text-secondary text-lg font-serif italic">{watch.model}</p>
                      </div>

                      {/* Main Image */}
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-sm mb-8 bg-surface">
                        <img
                          src={watch.mainImage}
                          alt={`${watch.brand} ${watch.model}`}
                          className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                          loading="lazy"
                        />
                      </div>

                      {/* Meta Info */}
                      <div className="flex items-center gap-6 mb-8 text-xs uppercase tracking-widest text-secondary/70 border-b border-white/10 pb-6">
                        <div className="flex items-center gap-2">
                          <MapPin size={14} />
                          {watch.purchaseLocation}
                        </div>
                      </div>

                      {/* Story */}
                      <div className="mb-8">
                        <p className="text-secondary leading-relaxed mb-4">
                          <span className="text-white font-medium block mb-1">The Story</span>
                          {watch.story}
                        </p>
                        <p className="text-secondary leading-relaxed">
                          <span className="text-white font-medium block mb-1">Why this watch?</span>
                          {watch.reason}
                        </p>
                      </div>

                      {/* Gallery Image (Single) */}
                      <div className="space-y-2">
                        <div className="aspect-[4/3] w-full overflow-hidden rounded-sm bg-surface">
                          <img
                            src={watch.galleryImage.src}
                            alt={watch.galleryImage.caption}
                            className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                            loading="lazy"
                          />
                        </div>
                        <p className="text-[10px] uppercase tracking-wider text-secondary/50 flex items-center gap-1">
                          <Camera size={10} />
                          {watch.galleryImage.caption}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-20 pt-12 border-t border-white/5 text-center">
                  <p className="text-secondary/60 text-base italic font-serif">
                    "Time is the only true luxury."
                  </p>
                </div>

              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
};

// Individual Project Component - Memoized to prevent unnecessary re-renders
interface ProjectItemProps {
  project: Project;
  index: number;
  onCaseStudyClick: (p: Project) => void;
  onWatchClick: (p: Project) => void;
}

const ProjectItem = memo<ProjectItemProps>(({ project, index, onCaseStudyClick, onWatchClick }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isWatchHovered, setIsWatchHovered] = useState(false);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"]
  });

  const y = useTransform(scrollYProgress, [0, 1], ["-5%", "5%"]);

  return (
    <div className="relative pl-8 md:pl-16">
      {/* Timeline Node - Adjusted top to align with year */}
      <div className="absolute left-[-5px] top-2 w-[9px] h-[9px] rounded-full bg-surface border border-secondary/50 z-20 group-hover:bg-white group-hover:border-white transition-colors duration-300"></div>

      <motion.div
        ref={ref}
        initial={{ opacity: 0, x: -20 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-10%" }}
        transition={{ duration: 0.8 }}
        className={`flex flex-col gap-6 cursor-pointer ${!isWatchHovered ? 'group' : ''}`}
        onClick={() => onCaseStudyClick(project)}
      >
        {/* Year Label - Timeline style - Clean */}
        <div className="flex items-center gap-4">
          <span className="font-mono text-sm text-secondary/70 group-hover:text-white transition-colors">
            {project.year}
          </span>
        </div>

        {/* Image Container */}
        <div className="w-full overflow-hidden rounded-sm bg-surface">
          <div className="relative overflow-hidden aspect-[16/10]">
            <motion.div style={{ y, scale: 1.05 }} className="w-full h-full relative">
              <img
                src={project.image}
                alt={project.title}
                className="w-full h-full object-cover transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] grayscale-[30%] group-hover:grayscale-0 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-500" />
            </motion.div>
          </div>
        </div>

        {/* Content Info */}
        <div className="flex flex-col md:flex-row justify-between items-start gap-4 md:gap-12 md:items-end">
          <div className="flex-1">
            <h3 className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold mb-2 group-hover:text-white transition-colors duration-300">
              {project.title}
            </h3>
            <span className="text-xs uppercase tracking-widest text-secondary/70 mb-4 block">
              {project.category}
            </span>
            <p className="text-secondary/80 max-w-xl text-lg leading-relaxed font-light group-hover:text-secondary transition-colors duration-300">
              {project.description}
            </p>
          </div>

          <div className="flex flex-col items-end gap-6 shrink-0">
            {/* Primary Action: Case Study */}
            <div className="flex items-center gap-2 text-white border-b border-white/30 pb-1 group-hover:border-white transition-all duration-300">
              <span className="text-xs font-bold uppercase tracking-widest">See Case Study</span>
              <ArrowUpRight size={14} className="text-white transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </div>

            {/* Secondary Action: Timepieces - Subtle */}
            {project.watches && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onWatchClick(project);
                }}
                onMouseEnter={() => setIsWatchHovered(true)}
                onMouseLeave={() => setIsWatchHovered(false)}
                className="flex items-center gap-2 px-4 py-2 border border-white/20 rounded-sm hover:bg-white/10 transition-colors duration-300"
              >
                <Watch size={12} className="text-secondary" />
                <span className="text-[10px] uppercase tracking-widest text-secondary font-medium">
                  Timepieces of {project.watchYear || project.year}
                </span>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}, (prevProps, nextProps) => {
  // Custom comparison - only re-render if project data changes
  return prevProps.project.id === nextProps.project.id &&
         prevProps.index === nextProps.index;
});

const Projects: React.FC<ProjectsProps> = ({ onCaseStudyClick }) => {
  const [selectedWatchProject, setSelectedWatchProject] = useState<Project | null>(null);

  // Memoize callbacks to prevent unnecessary re-renders of ProjectItem
  const handleWatchClick = useCallback((p: Project) => {
    setSelectedWatchProject(p);
  }, []);

  return (
    <section id="work" className="py-24 md:py-40 bg-transparent relative z-10">
      <div className="container mx-auto px-6 md:px-12 max-w-6xl">

        <div className="mb-20 md:mb-32">
          <h2 className="font-serif text-5xl md:text-7xl lg:text-8xl text-primary font-bold mb-8 tracking-tight">
            Sample work
          </h2>
          <p className="text-secondary text-lg md:text-xl max-w-2xl leading-relaxed font-light mb-6">
            A few selected projects where I tackled technical ambiguity and simplified complex workflows.
          </p>
          <p className="text-secondary text-lg md:text-xl max-w-2xl leading-relaxed font-light">
            In addition to product & UX design, I'm also a big enthusiast for mechanical watches. <span className="text-white">Click on the "Timepieces" button under each case study to learn more about the special watches I bought during that year.</span>
          </p>
        </div>

        {/* Timeline Container */}
        <div className="relative border-l border-white/10 ml-4 md:ml-0 space-y-32 md:space-y-48">
          {projects.map((project, index) => (
            <ProjectItem
              key={project.id}
              project={project}
              index={index}
              onCaseStudyClick={onCaseStudyClick}
              onWatchClick={handleWatchClick}
            />
          ))}
        </div>

        {/* Watch Details Overlay */}
        <WatchDrawer
          isOpen={!!selectedWatchProject}
          onClose={() => setSelectedWatchProject(null)}
          watches={selectedWatchProject?.watches}
          year={selectedWatchProject?.watchYear || selectedWatchProject?.year || ''}
        />

      </div>
    </section>
  );
};

export default Projects;