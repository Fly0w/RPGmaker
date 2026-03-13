import { defineStore } from "pinia";
import { ref } from "vue";

export type CellColor = string;

export type CellGrid = {
  id: string;
  name: string;
  width: number;
  height: number;
  // tableau 2D width x height, string (couleur) ou null
  cells: (CellColor | null)[][];
  createdAt: number;
  updatedAt: number;
};

export const useCellsStore = defineStore("cells", () => {
  const grids = ref<CellGrid[]>([]);
  const selectedGridId = ref<string | null>(null);

  function createEmptyGrid(
    width: number,
    height: number,
    name = "Nouvelle grille",
  ): CellGrid {
    const now = Date.now();
    return {
      id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      width,
      height,
      cells: Array.from({ length: height }, () =>
        Array.from({ length: width }, () => null),
      ),
      createdAt: now,
      updatedAt: now,
    };
  }

  function saveGridFromDom(
    root: HTMLElement,
    width: number,
    height: number,
    options?: { id?: string; name?: string },
  ) {
    const grid: (CellColor | null)[][] = Array.from(
      { length: height },
      () => Array.from({ length: width }, () => null),
    );

    const cells = root.querySelectorAll<HTMLButtonElement>(
      "button[data-x][data-y]",
    );
    cells.forEach((cell) => {
      const x = Number(cell.dataset.x);
      const y = Number(cell.dataset.y);
      const color = cell.dataset.color || "";
      if (Number.isNaN(x) || Number.isNaN(y)) return;
      if (
        x < 0 ||
        x >= width ||
        y < 0 ||
        y >= height ||
        !grid[y]
      )
        return;
      grid[y]![x] = color || null;
    });

    const existing = options?.id
      ? grids.value.find((g) => g.id === options.id)
      : null;
    const now = Date.now();

    if (existing) {
      existing.cells = grid;
      existing.updatedAt = now;
      if (options?.name) existing.name = options.name;
    } else {
      const newGrid: CellGrid = {
        id:
          options?.id ??
          `${now}-${Math.random().toString(36).slice(2, 8)}`,
        name: options?.name ?? "Grille sans nom",
        width,
        height,
        cells: grid,
        createdAt: now,
        updatedAt: now,
      };
      grids.value.unshift(newGrid);
      selectedGridId.value = newGrid.id;
    }
  }

  function deleteGrid(id: string) {
    grids.value = grids.value.filter((g) => g.id !== id);
    if (selectedGridId.value === id) {
      selectedGridId.value = grids.value[0]?.id ?? null;
    }
  }

  function selectGrid(id: string | null) {
    selectedGridId.value = id;
  }

  function getGrid(id: string) {
    return grids.value.find((g) => g.id === id) ?? null;
  }

  return {
    grids,
    selectedGridId,
    createEmptyGrid,
    saveGridFromDom,
    deleteGrid,
    selectGrid,
    getGrid,
  };
});
