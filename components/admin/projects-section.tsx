"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import {
  Field,
  Input,
  TextArea,
  Card,
  SaveButton,
  ImageUploadInline,
  uploadFile,
} from "./primitives";
import { PROJECT_IDS } from "./types";
import { galleryTypes } from "@/lib/gallery-types";

function GalleryTypeSelect({ value, onChange, inherit = false, label }: {
  value?: string;
  onChange: (value: string) => void;
  inherit?: boolean;
  label: string;
}) {
  return (
    <select aria-label={label} value={value || (inherit ? "" : "Web")}
      onChange={(event) => onChange(event.target.value)}
      className="w-full h-10 px-3 rounded-xl bg-neutral-900 border border-white/10 text-white text-sm">
      {inherit && <option value="">Use project category</option>}
      {galleryTypes.map((type) => <option key={type} value={type}>{type}</option>)}
    </select>
  );
}

export function ProjectsSection({
  data,
  onSave,
  loading,
  token,
}: {
  data: any[];
  onSave: (d: any[]) => void;
  loading: boolean;
  token: string;
}) {
  const [list, setList] = useState(data);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [imgLoading, setImgLoading] = useState<number | null>(null);
  const [galleryLoading, setGalleryLoading] = useState<string | null>(null);
  useEffect(() => {
    setList(data);
  }, [data]);
  const update = (i: number, v: any) => {
    const n = [...list];
    n[i] = v;
    setList(n);
  };
  const add = () => {
    const n = [
      ...list,
      {
        id: `p-${Date.now()}`,
        title: "New Project",
        category: "Category",
        description: "Description.",
        technologies: [],
        image: "",
        url: "",
        color: "#000000",
      },
    ];
    setList(n);
    setExpanded(n.length - 1);
  };
  const remove = (i: number) => {
    setList(list.filter((_, j) => j !== i));
    if (expanded === i) setExpanded(null);
  };
  const move = (i: number, d: number) => {
    const t = i + d;
    if (t < 0 || t >= list.length) return;
    const n = [...list];
    [n[i], n[t]] = [n[t], n[i]];
    setList(n);
    setExpanded(t);
  };
  const uploadImg = async (i: number, file: File) => {
    setImgLoading(i);
    // Same key the Images panel uses, so the upload lands on the project id
    // that every page reads rather than a "-image" suffix key.
    const url = await uploadFile(file, `project-${list[i].id}`, token);
    if (url) update(i, { ...list[i], image: url });
    setImgLoading(null);
  };

  const setGallery = (projectIndex: number, gallery: any[]) =>
    update(projectIndex, { ...list[projectIndex], gallery });

  const addGalleryImage = (i: number) =>
    setGallery(i, [...(list[i].gallery ?? []), { src: "", caption: "" }]);

  const removeGalleryImage = (i: number, index: number) =>
    setGallery(
      i,
      (list[i].gallery ?? []).filter(
        (_: any, position: number) => position !== index
      )
    );

  const updateGalleryImage = (i: number, index: number, patch: any) =>
    setGallery(
      i,
      (list[i].gallery ?? []).map((shot: any, position: number) =>
        position === index ? { ...shot, ...patch } : shot
      )
    );

  const uploadGalleryImage = async (i: number, index: number, file: File) => {
    // "gallery-…" is not a project key, so the upload route stores the file
    // without overwriting the project's hero image.
    const key = `gallery-${list[i].id}-${index}`;
    setGalleryLoading(key);
    const url = await uploadFile(file, key, token);
    if (url) updateGalleryImage(i, index, { src: url });
    setGalleryLoading(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white/90 tracking-tight">
          Projects
        </h1>
        <p className="text-sm text-white/30 mt-1">
          Your portfolio. Each project card on the landing page.
        </p>
      </div>
      {list.map((item: any, i: number) => (
        <Card key={i} className="!p-0 overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.04]">
            <div className="flex gap-0.5">
              <button
                onClick={() => move(i, -1)}
                disabled={i === 0}
                className="text-white/20 hover:text-white/50 disabled:opacity-20 p-1"
              >
                <ChevronUp size={12} />
              </button>
              <button
                onClick={() => move(i, 1)}
                disabled={i === list.length - 1}
                className="text-white/20 hover:text-white/50 disabled:opacity-20 p-1"
              >
                <ChevronDown size={12} />
              </button>
            </div>
            <span className="text-[11px] text-white/20 font-mono">
              #{i + 1}
            </span>
            <button
              onClick={() => setExpanded(expanded === i ? null : i)}
              className="flex-1 text-left text-sm text-white/60 hover:text-white/80 truncate"
            >
              {item.title}{" "}
              <span className="text-white/20">— {item.category}</span>
            </button>
            <button
              onClick={() => remove(i)}
              className="text-white/20 hover:text-red-400/70 p-1"
            >
              <Trash2 size={12} />
            </button>
          </div>
          {expanded === i && (
            <div className="p-4 space-y-3">
              <ImageUploadInline
                label="Project Screenshot"
                currentImage={item.image || ""}
                onUpload={(f) => uploadImg(i, f)}
                loading={imgLoading === i}
              />
              <Field label="Gallery category" hint="Default category for this project's images.">
                <GalleryTypeSelect label="Project gallery category" value={item.visualType}
                  onChange={(visualType) => update(i, { ...item, visualType })} />
              </Field>
              <Field
                label="Gallery"
                hint="Extra case-study images. Upload, then Save to apply."
              >
                <div className="space-y-2">
                  {(item.gallery ?? []).map((shot: any, gi: number) => (
                    <div
                      key={gi}
                      className="rounded-xl border border-white/[0.05] p-2 space-y-2"
                    >
                      <ImageUploadInline
                        label={`Image ${gi + 1}`}
                        currentImage={shot.src || ""}
                        onUpload={(f) => uploadGalleryImage(i, gi, f)}
                        loading={
                          galleryLoading === `gallery-${item.id}-${gi}`
                        }
                      />
                      <Input
                        value={shot.caption || ""}
                        onChange={(v) =>
                          updateGalleryImage(i, gi, { caption: v })
                        }
                        placeholder="Caption (optional)"
                      />
                      <GalleryTypeSelect label={`Image ${gi + 1} gallery category`} inherit
                        value={shot.visualType}
                        onChange={(visualType) => updateGalleryImage(i, gi, { visualType })} />
                      <button
                        onClick={() => removeGalleryImage(i, gi)}
                        className="text-[11px] text-white/25 hover:text-red-400/70 transition-colors"
                      >
                        Remove image
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => addGalleryImage(i)}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/[0.04] border border-white/[0.06] text-[11px] text-white/40 hover:text-white/70 transition-all"
                  >
                    <Plus size={11} /> Add gallery image
                  </button>
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Title">
                  <Input
                    value={item.title}
                    onChange={(v) => update(i, { ...item, title: v })}
                  />
                </Field>
                <Field label="Category">
                  <Input
                    value={item.category}
                    onChange={(v) => update(i, { ...item, category: v })}
                  />
                </Field>
              </div>
              <Field label="Description">
                <TextArea
                  value={item.description}
                  onChange={(v) =>
                    update(i, { ...item, description: v })
                  }
                  rows={2}
                />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Year">
                  <Input
                    value={item.year || ""}
                    onChange={(v) => update(i, { ...item, year: v })}
                  />
                </Field>
                <Field label="Status" hint="Completed · Prototype">
                  <Input
                    value={item.status || ""}
                    onChange={(v) => update(i, { ...item, status: v })}
                  />
                </Field>
                <Field label="Role">
                  <Input
                    value={item.role || ""}
                    onChange={(v) => update(i, { ...item, role: v })}
                  />
                </Field>
              </div>
              <Field label="Tagline" hint="One line, used in listings">
                <Input
                  value={item.tagline || ""}
                  onChange={(v) => update(i, { ...item, tagline: v })}
                />
              </Field>
              <Field label="Summary">
                <TextArea
                  value={item.summary || ""}
                  onChange={(v) => update(i, { ...item, summary: v })}
                  rows={2}
                />
              </Field>
              <Field label="Challenge">
                <TextArea
                  value={item.challenge || ""}
                  onChange={(v) => update(i, { ...item, challenge: v })}
                  rows={3}
                />
              </Field>
              <Field label="Approach">
                <TextArea
                  value={item.approach || ""}
                  onChange={(v) => update(i, { ...item, approach: v })}
                  rows={3}
                />
              </Field>
              <Field
                label="Implementation"
                hint="Technical implementation notes for the case study (optional)"
              >
                <TextArea
                  value={item.implementation || ""}
                  onChange={(v) =>
                    update(i, { ...item, implementation: v })
                  }
                  rows={3}
                />
              </Field>
              <Field label="Outcome">
                <TextArea
                  value={item.result || ""}
                  onChange={(v) => update(i, { ...item, result: v })}
                  rows={3}
                />
              </Field>
              <Field label="Technologies" hint="Comma-separated">
                <Input
                  value={(item.technologies || []).join(", ")}
                  onChange={(v) =>
                    update(i, {
                      ...item,
                      technologies: v
                        .split(",")
                        .map((s: string) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="Next.js, React, TypeScript"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Live URL" hint="Live demo or product link. Leave empty to hide">
                  <Input
                    value={item.url || ""}
                    onChange={(v) => update(i, { ...item, url: v })}
                  />
                </Field>
                <Field label="Source code URL" hint="Public repository link, if any">
                  <Input
                    value={item.repo || ""}
                    onChange={(v) => update(i, { ...item, repo: v })}
                  />
                </Field>
                <Field label="Accent Color">
                  <Input
                    value={item.color || "#000000"}
                    onChange={(v) => update(i, { ...item, color: v })}
                  />
                </Field>
              </div>
            </div>
          )}
        </Card>
      ))}
      <div className="flex gap-3">
        <button
          onClick={add}
          className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-white/[0.08] bg-white/[0.03] text-sm text-white/50 hover:text-white/70 hover:bg-white/[0.06] transition-all"
        >
          <Plus size={14} /> Add
        </button>
        <SaveButton onClick={() => onSave(list)} loading={loading} />
      </div>
    </div>
  );
}
