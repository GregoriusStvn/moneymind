"use client";

import React, { useMemo, useState } from "react";
import { Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Category, CategoryType } from "@/types/database";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/app/actions/categories";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { CATEGORY_ICONS, COLOR_SWATCHES, DynamicIcon } from "@/components/ui/icon-map";

export function CategoriesManager({ categories }: { categories: Category[] }) {
  const [activeTab, setActiveTab] = useState<CategoryType>("expense");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<CategoryType>("expense");
  const [icon, setIcon] = useState("tag");
  const [color, setColor] = useState("#0F3D32");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(
    () => categories.filter((c) => c.type === activeTab),
    [categories, activeTab]
  );

  const openCreate = () => {
    setEditing(null);
    setName("");
    setType(activeTab);
    setIcon("tag");
    setColor(activeTab === "income" ? "#16A34A" : "#EA580C");
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setType(cat.type);
    setIcon(cat.icon);
    setColor(cat.color);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Nama kategori wajib diisi.");
      return;
    }
    setSaving(true);
    const payload = { name: trimmedName, type, icon, color };
    const res = editing
      ? await updateCategoryAction(editing.id, payload)
      : await createCategoryAction(payload);
    setSaving(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(editing ? "Kategori diperbarui." : "Kategori baru ditambahkan.");
    setModalOpen(false);
  };

  const handleDelete = async (cat: Category) => {
    if (
      !window.confirm(
        `Hapus kategori "${cat.name}"? Anggaran bulanan yang memakai kategori ini akan ikut terhapus, sedangkan riwayat transaksi lama tetap aman tanpa kategori.`
      )
    ) {
      return;
    }
    const res = await deleteCategoryAction(cat.id);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Kategori dihapus.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Kategori</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Atur kategori pemasukan dan pengeluaran agar laporan analitik makin rapi.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>Tambah Kategori</span>
        </Button>
      </div>

      {/* Type Tabs */}
      <div className="inline-flex rounded-xl border border-border bg-surface-subtle p-1">
        <button
          type="button"
          onClick={() => setActiveTab("expense")}
          className={cn(
            "min-h-[40px] cursor-pointer rounded-lg px-4 text-sm font-medium transition-colors",
            activeTab === "expense"
              ? "bg-surface text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Pengeluaran ({categories.filter((c) => c.type === "expense").length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("income")}
          className={cn(
            "min-h-[40px] cursor-pointer rounded-lg px-4 text-sm font-medium transition-colors",
            activeTab === "income"
              ? "bg-surface text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Pemasukan ({categories.filter((c) => c.type === "income").length})
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="Belum ada kategori"
          description="Tambahkan kategori custom untuk mengelompokkan transaksimu."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Tambah Kategori
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cat) => (
            <Card key={cat.id}>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-subtle"
                    style={{ color: cat.color }}
                  >
                    <DynamicIcon name={cat.icon} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {cat.type === "income" ? "Pemasukan" : "Pengeluaran"}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEdit(cat)}
                    aria-label={`Edit kategori ${cat.name}`}
                    className="min-h-[38px] min-w-[38px] h-9 w-9"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(cat)}
                    aria-label={`Hapus kategori ${cat.name}`}
                    className="min-h-[38px] min-w-[38px] h-9 w-9 text-expense hover:text-expense"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Kategori" : "Tambah Kategori Baru"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="cat-name">Nama Kategori</Label>
              <Input
                id="cat-name"
                required
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Kopi & Jajan"
              />
            </div>

            <div>
              <Label htmlFor="cat-type">Tipe</Label>
              <Select
                id="cat-type"
                value={type}
                onChange={(e) => setType(e.target.value as CategoryType)}
              >
                <option value="expense">Pengeluaran</option>
                <option value="income">Pemasukan</option>
              </Select>
            </div>
          </div>

          <div>
            <Label>Ikon</Label>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
              {CATEGORY_ICONS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setIcon(item.key)}
                  title={item.label}
                  className={cn(
                    "flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border transition-colors",
                    icon === item.key
                      ? "border-brand bg-brand-subtle text-brand"
                      : "border-border bg-surface-subtle text-muted-foreground hover:text-foreground"
                  )}
                >
                  <DynamicIcon name={item.key} className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label>Warna</Label>
            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Pilih warna ${hex}`}
                  className={cn(
                    "h-8 w-8 cursor-pointer rounded-full border-2 transition-transform",
                    color === hex ? "scale-110 border-foreground" : "border-transparent"
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Simpan Perubahan" : "Simpan Kategori"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
