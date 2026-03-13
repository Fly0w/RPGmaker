<template>
  <main
    class="flex min-h-screen items-center justify-center p-6"
    @mouseup.prevent="stopDrawing"
  >
    <section
      class="w-full max-w-4xl rounded-2xl bg-slate-800/80 p-6 shadow-xl ring-1 ring-slate-700"
    >
      <header
        class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div class="space-y-2">
          <h1 class="text-2xl font-semibold tracking-tight text-slate-50">
            Éditeur de case 16×16
          </h1>
          <p class="text-sm text-slate-300">
            Dessine une cellule de tiles au format 16×16. Le zoom
            n&rsquo;affecte que l&rsquo;affichage, la grille logique reste
            toujours 16×16.
          </p>

          <!-- Liste des grilles sauvegardées (miniatures) -->
          <section class="mt-3 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-xs font-semibold uppercase tracking-wide text-slate-300">
                Grilles sauvegardées
              </h2>
              <button
                type="button"
                class="inline-flex items-center justify-center rounded border border-slate-600 px-2 py-0.5 text-[11px] font-medium text-slate-100 hover:bg-slate-700/70 active:translate-y-px"
                @click="createNewGrid"
              >
                Nouvelle grille
              </button>
            </div>

            <div
              v-if="cellsStore.grids.length"
              class="flex flex-wrap gap-2 rounded-lg bg-slate-900/70 p-2 ring-1 ring-slate-800"
            >
              <button
                v-for="grid in cellsStore.grids"
                :key="grid.id"
                type="button"
                class="group flex flex-col items-center gap-1 rounded-md border px-2 py-1 text-[10px] hover:border-sky-400 hover:bg-slate-800/70"
                :class="grid.id === cellsStore.selectedGridId
                  ? 'border-sky-500 bg-slate-800/80'
                  : 'border-slate-700 bg-slate-900/60'"
                @click="loadGrid(grid.id)"
              >
                <div
                  class="grid rounded-sm bg-slate-950/80 ring-1 ring-slate-700"
                  :style="{
                    width: '16px',
                    height: '16px',
                    gridTemplateColumns: `repeat(${grid.width}, 1fr)`,
                    gridTemplateRows: `repeat(${grid.height}, 1fr)`,
                  }"
                >
                  <div
                    v-for="(row, y) in grid.cells"
                    :key="y"
                    class="contents"
                  >
                    <div
                      v-for="(color, x) in row"
                      :key="x"
                      :style="{
                        width: '1px',
                        height: '1px',
                        backgroundColor: color || 'transparent',
                      }"
                    />
                  </div>
                </div>
                <span
                  class="max-w-[80px] truncate text-slate-200 group-hover:text-sky-300"
                >
                  {{ grid.name }}
                </span>
              </button>
            </div>
            <p v-else class="text-[11px] italic text-slate-500">
              Aucune grille sauvegardée pour le moment.
            </p>
          </section>
        </div>

        <div class="flex items-center gap-3">
          <label class="text-xs font-medium text-slate-300">
            Zoom
            <input
              v-model.number="zoom"
              type="range"
              min="8"
              max="40"
              step="2"
              class="mt-1 block w-40 cursor-pointer"
            />
          </label>
          <span class="text-xs tabular-nums text-slate-400">
            {{ zoom }} px
          </span>
        </div>
      </header>

      <section class="flex flex-col gap-6 lg:flex-row">
        <div class="flex flex-1 items-center justify-center">
          <div
            class="rounded-xl border border-slate-700 bg-slate-900/70 p-4 shadow-inner"
          >
            <div
              class="bg-slate-950/80"
              :style="{
                width: gridPixelSize + 'px',
                height: gridPixelSize + 'px',
              }"
            >
              <div
                class="relative"
                ref="gridRoot"
                :style="{
                  width: '100%',
                  height: '100%',
                  imageRendering: 'pixelated',
                  cursor: isMouseDown ? 'crosshair' : 'pointer',
                }"
                @mouseup.prevent="stopDrawing"
              >
                <div v-for="y in GRID_SIZE" :key="y - 1" class="flex">
                  <button
                    v-for="x in GRID_SIZE"
                    :key="x - 1"
                    type="button"
                    class="border border-slate-800 bg-transparent transition-colors duration-75"
                    :style="{
                      width: zoom + 'px',
                      height: zoom + 'px',
                    }"
                    :data-x="x - 1"
                    :data-y="y - 1"
                    data-painted="0"
                    @mousedown.prevent="startCellDraw($event)"
                    @mouseenter.prevent="drawOver($event)"
                  />
                </div>

                <!-- overlay for 16x16 grid lines if needed later -->
              </div>
            </div>
          </div>
        </div>

        <aside
          class="w-full max-w-xs space-y-4 rounded-xl bg-slate-900/60 p-4 ring-1 ring-slate-800"
        >
          <h2
            class="text-sm font-semibold uppercase tracking-wide text-slate-300"
          >
            Outils
          </h2>

          <div class="space-y-3 text-sm">
            <div class="space-y-1">
              <p class="text-xs font-medium text-slate-400">Couleur active</p>
              <div class="flex items-center gap-3">
                <div
                  class="h-7 w-7 rounded border border-slate-600"
                  :style="{ backgroundColor: activeColor }"
                />
                <input
                  v-model="activeColor"
                  type="color"
                  class="h-8 w-16 cursor-pointer rounded border border-slate-600 bg-slate-900"
                />
              </div>
            </div>

            <div class="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                class="inline-flex items-center justify-center rounded border border-slate-600 px-3 py-1 text-xs font-medium text-slate-100 hover:bg-slate-700/70 active:translate-y-px"
                @click="clearGrid"
              >
                Effacer la grille
              </button>
              <button
                type="button"
                class="inline-flex items-center justify-center rounded border border-emerald-600/70 bg-emerald-600/80 px-3 py-1 text-xs font-semibold text-emerald-50 shadow-sm hover:bg-emerald-500 active:translate-y-px"
                @click="saveGrid"
              >
                Sauvegarder la grille
              </button>
            </div>

            <p class="mt-2 text-xs leading-relaxed text-slate-400">
              Clique pour activer / désactiver un pixel. Maintiens le clic et
              déplace la souris pour dessiner en continu.
            </p>
          </div>
        </aside>
      </section>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { storeToRefs } from "pinia";
import { useCellsStore } from "~/stores/cells";
const GRID_SIZE = 16;

const zoom = ref(24); // taille d'un "pixel" à l'écran en px
const activeColor = ref("#38bdf8"); // cyan-400

const cellsStore = useCellsStore();
const { selectedGridId } = storeToRefs(cellsStore);

const isMouseDown = ref(false);
const drawMode = ref<"on" | "off" | null>(null);
const gridRoot = ref<HTMLElement | null>(null);

const gridPixelSize = computed(() => GRID_SIZE * zoom.value);

function startCellDraw(event: MouseEvent) {
  const target = event.target as HTMLButtonElement | null;
  if (!target) return;

  isMouseDown.value = true;
  drawMode.value = isCellPainted(target) ? "off" : "on";
  applyDrawModeToCell(target);
}

function stopDrawing() {
  isMouseDown.value = false;
  drawMode.value = null;
}

function drawOver(event: MouseEvent) {
  if (!isMouseDown.value) return;
  const target = event.target as HTMLButtonElement | null;
  if (!target) return;
  applyDrawModeToCell(target);
}

function applyDrawModeToCell(cell: HTMLButtonElement) {
  if (drawMode.value === "on") {
    setCellColor(cell, activeColor.value);
  } else if (drawMode.value === "off") {
    clearCellColor(cell);
  } else {
    // sécurité : bascule simple si le mode n'est pas encore défini
    if (isCellPainted(cell)) {
      clearCellColor(cell);
    } else {
      setCellColor(cell, activeColor.value);
    }
  }
}

function clearGrid() {
  const root = gridRoot.value;
  if (!root) return;

  const allCells = root.querySelectorAll<HTMLButtonElement>(
    "button[data-x][data-y]",
  );
  allCells.forEach((cell) => clearCellColor(cell));
}

function saveGrid() {
  const root = gridRoot.value;
  if (!root) return;

  cellsStore.saveGridFromDom(root, GRID_SIZE, GRID_SIZE, {
    id: selectedGridId.value ?? undefined,
  });
}

function createNewGrid() {
  const root = gridRoot.value;
  if (!root) return;

  clearGrid();
  cellsStore.saveGridFromDom(root, GRID_SIZE, GRID_SIZE, {
    name: `Grille ${cellsStore.grids.length + 1}`,
  });
}

function loadGrid(id: string) {
  const root = gridRoot.value;
  if (!root) return;
  const grid = cellsStore.getGrid(id);
  if (!grid) return;

  clearGrid();

  const cells = root.querySelectorAll<HTMLButtonElement>(
    "button[data-x][data-y]",
  );

  cells.forEach((cell) => {
    const x = Number(cell.dataset.x);
    const y = Number(cell.dataset.y);
    if (Number.isNaN(x) || Number.isNaN(y)) return;
    if (
      y < 0 ||
      y >= grid.height ||
      x < 0 ||
      x >= grid.width ||
      !grid.cells[y]
    )
      return;
    const color = grid.cells[y]?.[x] ?? null;
    if (color) {
      setCellColor(cell, color);
    } else {
      clearCellColor(cell);
    }
  });

  cellsStore.selectGrid(id);
}

function isCellPainted(cell: HTMLButtonElement) {
  return cell.dataset.painted === "1";
}

function setCellColor(cell: HTMLButtonElement, color: string) {
  cell.style.backgroundColor = color;
  cell.dataset.painted = "1";
  cell.dataset.color = color;
}

function clearCellColor(cell: HTMLButtonElement) {
  cell.style.backgroundColor = "transparent";
  cell.dataset.painted = "0";
  delete cell.dataset.color;
}
</script>
