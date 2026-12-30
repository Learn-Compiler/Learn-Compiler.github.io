'use client';

import React, { useState } from 'react';

type StageKey = 'cpp' | 'mlir' | 'lower' | 'llvm';

const STAGES: {
  key: StageKey;
  label: string;
  code: string;
  note: string;
  snippet: string;
}[] = [
  {
    key: 'cpp',
    label: 'C++',
    code: '01',
    note: 'OpConversionPattern + OpAdaptor · 类型安全重写',
    snippet: `struct AddIOpLowering : OpConversionPattern<arith::AddIOp> {
  LogicalResult matchAndRewrite(
      arith::AddIOp op, OpAdaptor adaptor,
      ConversionPatternRewriter &rewriter) const override {
    auto ty = getTypeConverter()->convertType(op.getType());
    if (!ty) return failure();
    rewriter.replaceOpWithNewOp<LLVM::AddOp>(
        op, ty, adaptor.getLhs(), adaptor.getRhs());
    return success();
  }
};`,
  },
  {
    key: 'mlir',
    label: 'MLIR',
    code: '02',
    note: '高层 SSA IR · 算子清晰、保留形状与语义',
    snippet: `func.func @main() {
  %c2  = arith.constant 2 : i32
  %c3  = arith.constant 3 : i32
  %sum = arith.addi %c2, %c3 : i32
  vector.print %sum : i32
  return
}`,
  },
  {
    key: 'lower',
    label: 'PASS',
    code: '03',
    note: '渐进式降级流水线 · 局部转换 + 胶水清理',
    snippet: `$ mlir-opt demo.mlir \\
    --convert-arith-to-llvm \\
    --convert-vector-to-llvm \\
    --convert-func-to-llvm \\
    --reconcile-unrealized-casts > demo.ll.mlir

[pass] canonicalizer: fold 2 + 3 -> 5
[pass] reconcile:     removed 3 unrealized casts`,
  },
  {
    key: 'llvm',
    label: 'LLVM',
    code: '04',
    note: '目标层 LLVM 方言 · 接近机器码并可直接 JIT',
    snippet: `llvm.func @main() {
  %0 = llvm.mlir.constant(5 : i32) : i32
  %1 = llvm.mlir.constant(5 : i64) : i64
  llvm.call @printI64(%1) : (i64) -> ()
  llvm.call @printNewline() : () -> ()
  llvm.return
}
// JIT 输出: 5`,
  },
];

export function CompilerMachine() {
  const [active, setActive] = useState<StageKey>('cpp');
  const [copied, setCopied] = useState(false);
  const current = STAGES.find((s) => s.key === active) ?? STAGES[0];

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(current.snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="lc-machine relative z-10 w-full min-w-0 max-w-full p-4 sm:p-5">
      {/* Top nameplate + LED indicator */}
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ background: 'var(--orange)', boxShadow: '0 0 8px var(--orange)' }}
          />
          <span className="lc-readout font-bold" style={{ color: 'var(--ink)' }}>
            LC-01 · IR PIPELINE
          </span>
        </div>
        <span className="lc-readout" style={{ color: 'var(--ink-muted)' }}>
          STAGE {current.code} / 04
        </span>
      </div>

      {/* Recessed glass CRT screen */}
      <div
        className="overflow-hidden rounded-xl border border-black/40 p-4 sm:p-5"
        style={{ background: 'var(--glass)' }}
      >
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <span className="font-mono text-[11px] text-[#ff8757]">
            ● {current.label} — {current.note}
          </span>
          <button
            type="button"
            onClick={copySnippet}
            className="rounded border border-white/15 px-2 py-0.5 font-mono text-[10px] text-white/75 transition hover:border-[#ff8757] hover:text-white cursor-pointer"
          >
            {copied ? '已复制' : 'COPY'}
          </button>
        </div>
        <pre className="m-0 min-h-[210px] overflow-x-auto font-mono text-[12px] leading-[1.65] text-[#e9e7e1]">
          <code>{current.snippet}</code>
        </pre>
      </div>

      {/* Tactile hardware keycap row */}
      <div
        className="mt-4 grid grid-cols-4 gap-2 rounded-xl p-2"
        style={{ background: 'var(--seat)' }}
      >
        {STAGES.map((stage) => {
          const isActive = stage.key === active;
          return (
            <button
              key={stage.key}
              type="button"
              data-active={isActive}
              onClick={() => setActive(stage.key)}
              className="lc-keycap flex flex-col items-start rounded-lg px-3 py-2 text-left cursor-pointer"
              style={
                isActive
                  ? {
                      background: 'var(--orange)',
                      color: 'var(--on-orange)',
                    }
                  : undefined
              }
            >
              <span className="font-mono text-[10px] font-bold opacity-70">{stage.code}</span>
              <span className="font-mono text-xs font-extrabold tracking-wide">
                {stage.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Subtle speaker grill dots */}
      <div className="mt-3 flex items-center justify-between px-1">
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: 10 }).map((_, i) => (
            <span
              key={i}
              className="h-1 w-1 rounded-full"
              style={{ background: 'var(--ink-muted)', opacity: 0.45 }}
            />
          ))}
        </div>
        <span className="lc-readout" style={{ color: 'var(--ink-muted)' }}>
          C++17 · ZERO DEPS · CI VERIFIED
        </span>
      </div>
    </div>
  );
}
