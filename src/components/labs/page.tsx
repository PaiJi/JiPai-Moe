import clsx from "clsx";
import projectJson from "@content/projects.json";
import { ContainerStyle } from "@utils/define";

export default function Labs() {
  return (
    <main>
      <section
        className={clsx(
          "pixel-card-titled w-full grid grid-cols-1 gap-4 p-7 pt-9 mb-10",
          ContainerStyle
        )}
      >
        <h2 className="pixel-sticky-title" data-pin="plus">实验室</h2>
        {projectJson.map((project) => (
          <ProjectCard key={project.name} project={project} />
        ))}
      </section>
    </main>
  );
}

function ProjectCard({
  project,
}: {
  project: {
    name: string;
    description: string;
    url: string;
    languages: string[];
  };
}) {
  return (
    <a
      href={project.url}
      referrerPolicy="no-referrer"
      className="pixel-subcard p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
    >
      <div>
        <h3 className="text-lg font-bold text-slate-700">{project.name}</h3>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {project.languages.map((language) => (
            <span
              key={language}
              className="text-xs font-mono text-slate-400 px-1.5 py-0.5 border border-slate-300/50"
            >
              {language}
            </span>
          ))}
        </div>
      </div>
      <p className="text-sm text-slate-500 sm:text-right">
        {project.description}
      </p>
    </a>
  );
}
