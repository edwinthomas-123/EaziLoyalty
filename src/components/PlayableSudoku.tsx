"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, RotateCcw, Sparkles, X } from "lucide-react";

// Compact 4x4 playable Mini-Sudoku inspired by the Candour Corner Club study video
const INITIAL_GRID: (number | null)[][] = [
  [1, null, null, 4],
  [null, 4, 1, null],
  [null, 1, 4, null],
  [4, null, null, 2],
];

const SOLUTION: number[][] = [
  [1, 2, 3, 4],
  [3, 4, 1, 2],
  [2, 1, 4, 3],
  [4, 3, 2, 1],
];

export function PlayableSudokuModal({ open, onClose, onWin }: { open: boolean; onClose: () => void; onWin?: () => void }) {
  const [grid, setGrid] = useState<(number | null)[][]>(() => INITIAL_GRID.map((r) => [...r]));
  const [selected, setSelected] = useState<[number, number] | null>([0, 1]);
  const [won, setWon] = useState(false);

  const mistakes = useMemo(() => {
    let count = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (grid[r][c] !== null && grid[r][c] !== SOLUTION[r][c]) count++;
      }
    }
    return count;
  }, [grid]);

  if (!open) return null;

  const fillCell = (num: number) => {
    if (!selected || won) return;
    const [r, c] = selected;
    if (INITIAL_GRID[r][c] !== null) return;
    const next = grid.map((row) => [...row]);
    next[r][c] = num;
    setGrid(next);

    const solved = next.every((row, ri) => row.every((val, ci) => val === SOLUTION[ri][ci]));
    if (solved) {
      setWon(true);
      onWin?.();
    }
  };

  const reset = () => {
    setGrid(INITIAL_GRID.map((r) => [...r]));
    setWon(false);
    setSelected([0, 1]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B5374]/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xs rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-[#0B5374]">Corner Club Sudoku</h3>
            <p className="text-xs text-[#5CB2C7]">Solve while your order is brewing</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E3EBF0] text-[#0B5374]"
            aria-label="Close Sudoku"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-2xl bg-[#0B5374] p-2">
          {grid.map((row, r) =>
            row.map((val, c) => {
              const locked = INITIAL_GRID[r][c] !== null;
              const isSel = selected?.[0] === r && selected?.[1] === c;
              const wrong = val !== null && val !== SOLUTION[r][c];
              return (
                <button
                  key={`${r}-${c}`}
                  onClick={() => !locked && setSelected([r, c])}
                  className={`flex aspect-square items-center justify-center rounded-xl font-mono text-lg font-black transition ${
                    locked
                      ? "bg-[#99DBE5] text-[#0B5374]"
                      : isSel
                      ? "bg-[#EAB308] text-[#0B5374] ring-2 ring-white"
                      : wrong
                      ? "bg-red-100 text-red-600"
                      : "bg-white text-[#0B5374] hover:bg-[#E3EBF0]"
                  }`}
                >
                  {val ?? ""}
                </button>
              );
            })
          )}
        </div>

        {won ? (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#99DBE5]/50 p-3 text-xs font-extrabold text-[#0B5374]">
            <CheckCircle2 className="h-5 w-5 text-[#EAB308]" />
            <span>You solved it! Show staff for a free cookie bite.</span>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  onClick={() => fillCell(n)}
                  className="rounded-xl bg-[#0B5374] py-2.5 font-mono text-base font-black text-white transition active:scale-95"
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-[#0B5374]/70">
              <span>{mistakes > 0 ? `${mistakes} cell(s) need fixing` : "No mistakes yet!"}</span>
              <button onClick={reset} className="inline-flex items-center gap-1 font-bold text-[#5CB2C7]">
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </>
        )}

        <button
          onClick={() => {
            setGrid(SOLUTION.map((r) => [...r]));
            setWon(true);
            onWin?.();
          }}
          className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-[#E3EBF0] py-2 text-[11px] font-bold text-[#0B5374]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#EAB308]" /> Demo Instant Solve
        </button>
      </div>
    </div>
  );
}
