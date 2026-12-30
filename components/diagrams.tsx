import React from 'react';

function DiagramFrame({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="my-6 rounded-xl border border-fd-border bg-fd-card p-4 overflow-x-auto not-prose">
      <div className="mb-3 text-xs font-semibold tracking-wide text-fd-muted-foreground">
        {title}
      </div>
      {children}
    </figure>
  );
}

export function LearningRoadmapDiagram() {
  const nodes = [
    { code: 'L0', title: '名词扫盲', sub: '先读一遍', color: '#64748b' },
    { code: 'L1', title: '语言基础', sub: '必会 · 8例', color: '#ea580c' },
    { code: 'L2', title: '现代惯用法', sub: '读懂即可 · 2例', color: '#2563eb' },
    { code: 'L3', title: 'LLVM 工具库', sub: '高频查表 · 1例', color: '#16a34a' },
    { code: 'L4', title: 'MLIR 设计', sub: '核心重点 · 4例', color: '#9333ea' },
    { code: 'L5', title: '渐进式降级', sub: '核心重点 · 实战', color: '#dc2626' },
  ];
  return (
    <DiagramFrame title="MLIR × C++ 基础课程学习路线（L0 ~ L5）">
      <svg
        viewBox="0 0 860 112"
        className="w-full min-w-[680px] h-auto"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <marker
            id="lc-arr-road"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-fd-muted-foreground" />
          </marker>
        </defs>
        {nodes.map((n, i) => {
          const x = 10 + i * 142;
          return (
            <g key={n.code}>
              <rect
                x={x}
                y={14}
                width={122}
                height={84}
                rx={12}
                className="fill-fd-secondary"
                stroke={n.color}
                strokeWidth={2}
              />
              <text
                x={x + 61}
                y={38}
                textAnchor="middle"
                fontSize={13}
                fontWeight={800}
                fill={n.color}
                fontFamily="monospace"
              >
                {n.code}
              </text>
              <text
                x={x + 61}
                y={60}
                textAnchor="middle"
                fontSize={13}
                fontWeight={700}
                className="fill-fd-foreground"
              >
                {n.title}
              </text>
              <text
                x={x + 61}
                y={80}
                textAnchor="middle"
                fontSize={10.5}
                className="fill-fd-muted-foreground"
              >
                {n.sub}
              </text>
              {i < nodes.length - 1 && (
                <line
                  x1={x + 124}
                  y1={56}
                  x2={x + 139}
                  y2={56}
                  className="stroke-fd-muted-foreground"
                  strokeWidth={2}
                  markerEnd="url(#lc-arr-road)"
                />
              )}
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}

export function NestedIrDiagram() {
  return (
    <DiagramFrame title="MLIR 五层嵌套 IR 结构：Operation → Region → Block → Operation">
      <svg
        viewBox="0 0 760 286"
        className="w-full min-w-[600px] h-auto"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x={12}
          y={10}
          width={736}
          height={266}
          rx={14}
          className="fill-fd-secondary"
          stroke="#ea580c"
          strokeWidth={2}
        />
        <text x={28} y={34} fontSize={13} fontWeight={800} fill="#ea580c">
          ModuleOp（顶层也是 Operation）→ Region → Block
        </text>
        <rect
          x={32}
          y={48}
          width={696}
          height={212}
          rx={12}
          className="fill-fd-card"
          stroke="#2563eb"
          strokeWidth={1.8}
        />
        <text x={48} y={72} fontSize={13} fontWeight={700} fill="#2563eb">
          func.func {'{sym_name = @loop_demo}'}（Operation）→ Region → Block
        </text>
        <rect
          x={52}
          y={88}
          width={656}
          height={36}
          rx={8}
          className="fill-fd-secondary stroke-fd-border"
          strokeWidth={1.3}
        />
        <text
          x={68}
          y={111}
          fontSize={12.5}
          fontFamily="monospace"
          className="fill-fd-foreground"
        >
          %0 = arith.constant {'{value = 1}'} : i32 // Attribute (静态常量) + Location
        </text>
        <rect
          x={52}
          y={136}
          width={656}
          height={108}
          rx={10}
          className="fill-fd-secondary"
          stroke="#9333ea"
          strokeWidth={1.8}
        />
        <text x={68} y={160} fontSize={13} fontWeight={700} fill="#9333ea">
          scf.for {'{lower = 0, upper = 4, step = 1}'}（嵌套 Operation）→ Region → Block
        </text>
        <rect
          x={74}
          y={176}
          width={612}
          height={50}
          rx={8}
          className="fill-fd-card"
          stroke="#16a34a"
          strokeWidth={1.6}
        />
        <text
          x={90}
          y={200}
          fontSize={12.5}
          fontFamily="monospace"
          className="fill-fd-foreground"
        >
          %3 = arith.addi(%0, %1) : i32 // Operands (动态 SSA Value)
        </text>
        <text x={90} y={218} fontSize={11} className="fill-fd-muted-foreground">
          每一层都是 Operation → Region → Block → Operation，因此必须用递归 walk() 遍历。
        </text>
      </svg>
    </DiagramFrame>
  );
}

export function ValueHierarchyDiagram() {
  return (
    <DiagramFrame title="Value 通用句柄与细分视图">
      <svg
        viewBox="0 0 640 166"
        className="w-full min-w-[500px] h-auto"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <marker
            id="lc-arr-val"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-fd-muted-foreground" />
          </marker>
        </defs>
        <rect
          x={175}
          y={10}
          width={290}
          height={52}
          rx={10}
          className="fill-fd-secondary"
          stroke="#ea580c"
          strokeWidth={2}
        />
        <text
          x={320}
          y={33}
          textAnchor="middle"
          fontSize={14}
          fontWeight={800}
          fill="#ea580c"
          fontFamily="monospace"
        >
          Value
        </text>
        <text
          x={320}
          y={51}
          textAnchor="middle"
          fontSize={11.5}
          className="fill-fd-muted-foreground"
        >
          通用值句柄（按值传递，单指针极轻量）
        </text>
        <line
          x1={255}
          y1={62}
          x2={165}
          y2={100}
          className="stroke-fd-muted-foreground"
          strokeWidth={2}
          markerEnd="url(#lc-arr-val)"
        />
        <line
          x1={385}
          y1={62}
          x2={475}
          y2={100}
          className="stroke-fd-muted-foreground"
          strokeWidth={2}
          markerEnd="url(#lc-arr-val)"
        />
        <rect
          x={24}
          y={102}
          width={268}
          height={52}
          rx={10}
          className="fill-fd-card"
          stroke="#2563eb"
          strokeWidth={1.8}
        />
        <text
          x={158}
          y={125}
          textAnchor="middle"
          fontSize={13.5}
          fontWeight={700}
          fill="#2563eb"
          fontFamily="monospace"
        >
          OpResult
        </text>
        <text
          x={158}
          y={143}
          textAnchor="middle"
          fontSize={11.5}
          className="fill-fd-muted-foreground"
        >
          某个 Operation 产生的结果（如 %2）
        </text>
        <rect
          x={348}
          y={102}
          width={268}
          height={52}
          rx={10}
          className="fill-fd-card"
          stroke="#16a34a"
          strokeWidth={1.8}
        />
        <text
          x={482}
          y={125}
          textAnchor="middle"
          fontSize={13.5}
          fontWeight={700}
          fill="#16a34a"
          fontFamily="monospace"
        >
          BlockArgument
        </text>
        <text
          x={482}
          y={143}
          textAnchor="middle"
          fontSize={11.5}
          className="fill-fd-muted-foreground"
        >
          函数或基本块的输入参数（如 %0, %1）
        </text>
      </svg>
    </DiagramFrame>
  );
}

export function LoweringPipelineDiagram() {
  const layers = [
    ['1. 高层算子层', 'TOSA / StableHLO / Linalg on Tensor', '算子融合、循环分块 (Tiling)、布局变换', '#9333ea'],
    ['2. 内存化层', 'Bufferization（tensor → memref）', '显式内存分配、缓冲区复用、消除多余拷贝', '#2563eb'],
    ['3. 结构化循环 + 向量层', 'SCF (for/if) + Vector + Arith', '循环展开、SIMD 向量化、常量折叠', '#0891b2'],
    ['4. 控制流图层', 'CF (cf.br / cf.cond_br) + Arith', '把结构化循环拆成底层基本块跳转', '#16a34a'],
    ['5. LLVM 方言层', 'llvm.*（!llvm.ptr, i64）', '对齐 LLVM 类型系统 + reconcile 撕掉胶水 cast', '#ca8a04'],
    ['6. LLVM IR → 机器码', '.ll → JIT / 目标硬件后端', '指令选择、寄存器分配、指令调度执行', '#dc2626'],
  ];
  return (
    <DiagramFrame title="MLIR 六层渐进式降级（Progressive Lowering）阶梯">
      <svg
        viewBox="0 0 760 404"
        className="w-full min-w-[600px] h-auto"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <marker
            id="lc-arr-low"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-fd-muted-foreground" />
          </marker>
        </defs>
        {layers.map(([lvl, dialects, opt, color], i) => {
          const y = 10 + i * 65;
          return (
            <g key={lvl}>
              <rect
                x={20}
                y={y}
                width={720}
                height={48}
                rx={10}
                className="fill-fd-secondary"
                stroke={color}
                strokeWidth={1.8}
              />
              <rect x={20} y={y} width={8} height={48} rx={4} fill={color} />
              <text x={42} y={y + 21} fontSize={13} fontWeight={800} fill={color}>
                {lvl}
              </text>
              <text
                x={205}
                y={y + 21}
                fontSize={12.5}
                fontWeight={700}
                fontFamily="monospace"
                className="fill-fd-foreground"
              >
                {dialects}
              </text>
              <text x={42} y={y + 39} fontSize={11.5} className="fill-fd-muted-foreground">
                {opt}
              </text>
              {i < layers.length - 1 && (
                <line
                  x1={380}
                  y1={y + 48}
                  x2={380}
                  y2={y + 63}
                  className="stroke-fd-muted-foreground"
                  strokeWidth={2}
                  markerEnd="url(#lc-arr-low)"
                />
              )}
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}

export function ModelCompilerPipelineDiagram() {
  const stages = [
    { top: 'Frontend', title: 'ONNX / PyTorch', sub: 'GraphProto / torch.fx', color: '#ea580c' },
    { top: '01~02', title: 'TOSA Dialect', sub: '统一高层张量 IR + 自定义 Pass', color: '#2563eb' },
    { top: '03', title: 'Linalg (Tensor)', sub: 'batch_matmul / generic', color: '#16a34a' },
    { top: '04', title: 'MemRef', sub: 'One-Shot Bufferize', color: '#9333ea' },
    { top: '05', title: 'SCF Loops', sub: '显式嵌套 for 循环', color: '#ca8a04' },
    { top: '06~08', title: 'LLVM IR → .so', sub: 'clang++-19 原生动态库', color: '#dc2626' },
  ];
  return (
    <DiagramFrame title="mini-modelc 端到端渐进式降级流水线（MLIR 19.1.7 实测）">
      <svg
        viewBox="0 0 920 118"
        className="w-full min-w-[740px] h-auto"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <marker
            id="lc-arr-mc"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-fd-muted-foreground" />
          </marker>
        </defs>
        {stages.map((s, i) => {
          const x = 8 + i * 152;
          return (
            <g key={s.title}>
              <rect
                x={x}
                y={14}
                width={134}
                height={90}
                rx={12}
                className="fill-fd-secondary"
                stroke={s.color}
                strokeWidth={2}
              />
              <text
                x={x + 67}
                y={36}
                textAnchor="middle"
                fontSize={11}
                fontWeight={800}
                fill={s.color}
                fontFamily="monospace"
              >
                {s.top}
              </text>
              <text
                x={x + 67}
                y={60}
                textAnchor="middle"
                fontSize={12.5}
                fontWeight={700}
                className="fill-fd-foreground"
              >
                {s.title}
              </text>
              <text
                x={x + 67}
                y={82}
                textAnchor="middle"
                fontSize={10.5}
                className="fill-fd-muted-foreground"
              >
                {s.sub}
              </text>
              {i < stages.length - 1 && (
                <line
                  x1={x + 134}
                  y1={59}
                  x2={x + 150}
                  y2={59}
                  className="stroke-fd-muted-foreground"
                  strokeWidth={2}
                  markerEnd="url(#lc-arr-mc)"
                />
              )}
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}

export function FrontendBridgeDiagram() {
  return (
    <DiagramFrame title="双前端收敛：ONNX 与 PyTorch 共享同一套 TosaEmitter">
      <svg
        viewBox="0 0 780 180"
        className="w-full min-w-[620px] h-auto"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <marker
            id="lc-arr-fb"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-fd-muted-foreground" />
          </marker>
        </defs>
        <rect x={20} y={18} width={190} height={60} rx={10} className="fill-fd-secondary" stroke="#ea580c" strokeWidth={2} />
        <text x={115} y={44} textAnchor="middle" fontSize={13} fontWeight={700} className="fill-fd-foreground">ONNX (.onnx)</text>
        <text x={115} y={64} textAnchor="middle" fontSize={11} className="fill-fd-muted-foreground">Gemm / Relu / Initializer</text>

        <rect x={20} y={102} width={190} height={60} rx={10} className="fill-fd-secondary" stroke="#2563eb" strokeWidth={2} />
        <text x={115} y={128} textAnchor="middle" fontSize={13} fontWeight={700} className="fill-fd-foreground">PyTorch (nn.Module)</text>
        <text x={115} y={148} textAnchor="middle" fontSize={11} className="fill-fd-muted-foreground">torch.fx.symbolic_trace</text>

        <line x1={210} y1={48} x2={278} y2={82} className="stroke-fd-muted-foreground" strokeWidth={2} markerEnd="url(#lc-arr-fb)" />
        <line x1={210} y1={132} x2={278} y2={98} className="stroke-fd-muted-foreground" strokeWidth={2} markerEnd="url(#lc-arr-fb)" />

        <rect x={282} y={50} width={196} height={80} rx={12} className="fill-fd-secondary" stroke="#16a34a" strokeWidth={2} />
        <text x={380} y={82} textAnchor="middle" fontSize={13} fontWeight={800} className="fill-fd-foreground">TosaEmitter</text>
        <text x={380} y={102} textAnchor="middle" fontSize={11} className="fill-fd-muted-foreground">01_tosa.mlir</text>
        <text x={380} y={118} textAnchor="middle" fontSize={10} className="fill-fd-muted-foreground">ONNX 18 ops / PT 16 ops</text>

        <line x1={478} y1={90} x2={546} y2={90} className="stroke-fd-muted-foreground" strokeWidth={2} markerEnd="url(#lc-arr-fb)" />

        <rect x={550} y={50} width={210} height={80} rx={12} className="fill-fd-secondary" stroke="#9333ea" strokeWidth={2} />
        <text x={655} y={80} textAnchor="middle" fontSize={13} fontWeight={800} className="fill-fd-foreground">--canonicalize</text>
        <text x={655} y={101} textAnchor="middle" fontSize={11} className="fill-fd-muted-foreground">折叠冗余 reshape 后</text>
        <text x={655} y={118} textAnchor="middle" fontSize={11} fontWeight={700} fill="#9333ea">完全收敛为 19 行相同 IR</text>
      </svg>
    </DiagramFrame>
  );
}

export function MemRefAbiDiagram() {
  const fields = [
    { name: 'allocatedPtr', type: 'float*', desc: '原始 malloc 基址（free 时传它）', color: '#dc2626' },
    { name: 'alignedPtr', type: 'float*', desc: '对齐后数据起始地址', color: '#ea580c' },
    { name: 'offset', type: 'int64_t', desc: '逻辑元素偏移（通常为 0）', color: '#ca8a04' },
    { name: 'sizes[2]', type: 'int64_t[2]', desc: '各维度长度，如 {1, 4}', color: '#16a34a' },
    { name: 'strides[2]', type: 'int64_t[2]', desc: '行主序步长，如 {4, 1}', color: '#2563eb' },
  ];
  return (
    <DiagramFrame title="MLIR 2D MemRef C 接口描述符（StridedMemRefType<float, 2>）">
      <svg
        viewBox="0 0 820 132"
        className="w-full min-w-[660px] h-auto"
        xmlns="http://www.w3.org/2000/svg"
      >
        {fields.map((f, i) => {
          const x = 10 + i * 161;
          return (
            <g key={f.name}>
              <rect
                x={x}
                y={16}
                width={153}
                height={96}
                rx={10}
                className="fill-fd-secondary"
                stroke={f.color}
                strokeWidth={2}
              />
              <text
                x={x + 76}
                y={42}
                textAnchor="middle"
                fontSize={12.5}
                fontWeight={800}
                fill={f.color}
                fontFamily="monospace"
              >
                {f.name}
              </text>
              <text
                x={x + 76}
                y={64}
                textAnchor="middle"
                fontSize={11}
                fontFamily="monospace"
                className="fill-fd-foreground"
              >
                {f.type}
              </text>
              <text
                x={x + 76}
                y={90}
                textAnchor="middle"
                fontSize={10.2}
                className="fill-fd-muted-foreground"
              >
                {f.desc}
              </text>
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}

export function PyPTOArchitectureDiagram() {
  const nodes = [
    { top: 'DSL', title: '@pypto.kernel', sub: 'Python AST 前端', color: '#ea580c' },
    { top: 'TableGen', title: 'pypto Dialect', sub: '!pypto.tile / 6 Ops', color: '#2563eb' },
    { top: 'Pass 1', title: 'pypto-fusion', sub: '消 2 组 GM 往返', color: '#16a34a' },
    { top: 'Pass 2', title: 'core-schedule', sub: 'AIC/AIV + 1 tsync', color: '#9333ea' },
    { top: 'Pass 3', title: 'double-buffer', sub: 'Ping-Pong 双槽规划', color: '#ca8a04' },
    { top: 'Lower', title: 'SCF → LLVM .so', sub: '实测 12.24x 加速', color: '#dc2626' },
  ];
  return (
    <DiagramFrame title="mini-pypto 编译架构：Python Tile DSL → 自定义 MLIR 方言 → 优化与原生执行">
      <svg
        viewBox="0 0 920 118"
        className="w-full min-w-[740px] h-auto"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <marker
            id="lc-arr-pto"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-fd-muted-foreground" />
          </marker>
        </defs>
        {nodes.map((n, i) => {
          const x = 8 + i * 152;
          return (
            <g key={n.title}>
              <rect
                x={x}
                y={14}
                width={134}
                height={90}
                rx={12}
                className="fill-fd-secondary"
                stroke={n.color}
                strokeWidth={2}
              />
              <text
                x={x + 67}
                y={36}
                textAnchor="middle"
                fontSize={11}
                fontWeight={800}
                fill={n.color}
                fontFamily="monospace"
              >
                {n.top}
              </text>
              <text
                x={x + 67}
                y={60}
                textAnchor="middle"
                fontSize={12.5}
                fontWeight={700}
                className="fill-fd-foreground"
              >
                {n.title}
              </text>
              <text
                x={x + 67}
                y={82}
                textAnchor="middle"
                fontSize={10.5}
                className="fill-fd-muted-foreground"
              >
                {n.sub}
              </text>
              {i < nodes.length - 1 && (
                <line
                  x1={x + 134}
                  y1={59}
                  x2={x + 150}
                  y2={59}
                  className="stroke-fd-muted-foreground"
                  strokeWidth={2}
                  markerEnd="url(#lc-arr-pto)"
                />
              )}
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}

export function PyPTOFusionMemoryDiagram() {
  return (
    <DiagramFrame title="Tile 融合对比（256×256 f32）：消除中间 GM/HBM 往返（实测 -57.1% 访存流量）">
      <svg
        viewBox="0 0 820 198"
        className="w-full min-w-[660px] h-auto"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <marker
            id="lc-arr-fm"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-fd-muted-foreground" />
          </marker>
        </defs>

        {/* Unfused Row */}
        <text x={16} y={26} fontSize={12} fontWeight={800} fill="#dc2626">未融合基线（GM = 1,793 KiB · AI = 18.35 FLOPs/B）</text>
        <rect x={16} y={38} width={110} height={44} rx={8} className="fill-fd-secondary" stroke="#dc2626" strokeWidth={1.8} />
        <text x={71} y={64} textAnchor="middle" fontSize={11.5} fontWeight={700} className="fill-fd-foreground">tmatmul (AIC)</text>
        <line x1={126} y1={60} x2={152} y2={60} className="stroke-fd-muted-foreground" strokeWidth={1.8} markerEnd="url(#lc-arr-fm)" />
        <rect x={156} y={38} width={118} height={44} rx={8} fill="#fee2e2" stroke="#dc2626" strokeWidth={1.8} />
        <text x={215} y={58} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#991b1b">GM tmp_mm</text>
        <text x={215} y={73} textAnchor="middle" fontSize={9.5} fill="#991b1b">W+R = 512 KiB</text>
        <line x1={274} y1={60} x2={300} y2={60} className="stroke-fd-muted-foreground" strokeWidth={1.8} markerEnd="url(#lc-arr-fm)" />
        <rect x={304} y={38} width={104} height={44} rx={8} className="fill-fd-secondary" stroke="#2563eb" strokeWidth={1.8} />
        <text x={356} y={64} textAnchor="middle" fontSize={11.5} fontWeight={700} className="fill-fd-foreground">tadd (AIV)</text>
        <line x1={408} y1={60} x2={434} y2={60} className="stroke-fd-muted-foreground" strokeWidth={1.8} markerEnd="url(#lc-arr-fm)" />
        <rect x={438} y={38} width={118} height={44} rx={8} fill="#fee2e2" stroke="#dc2626" strokeWidth={1.8} />
        <text x={497} y={58} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#991b1b">GM tmp_add</text>
        <text x={497} y={73} textAnchor="middle" fontSize={9.5} fill="#991b1b">W+R = 512 KiB</text>
        <line x1={556} y1={60} x2={582} y2={60} className="stroke-fd-muted-foreground" strokeWidth={1.8} markerEnd="url(#lc-arr-fm)" />
        <rect x={586} y={38} width={104} height={44} rx={8} className="fill-fd-secondary" stroke="#2563eb" strokeWidth={1.8} />
        <text x={638} y={64} textAnchor="middle" fontSize={11.5} fontWeight={700} className="fill-fd-foreground">trelu (AIV)</text>
        <line x1={690} y1={60} x2={716} y2={60} className="stroke-fd-muted-foreground" strokeWidth={1.8} markerEnd="url(#lc-arr-fm)" />
        <rect x={720} y={38} width={84} height={44} rx={8} className="fill-fd-secondary" stroke="#64748b" strokeWidth={1.8} />
        <text x={762} y={64} textAnchor="middle" fontSize={11} fontWeight={700} className="fill-fd-foreground">GM Out</text>

        {/* Fused Row */}
        <text x={16} y={118} fontSize={12} fontWeight={800} fill="#16a34a">PyPTO 融合后（GM = 769 KiB · AI = 42.78 FLOPs/B · 省 1,024 KiB！）</text>
        <rect x={16} y={128} width={674} height={54} rx={12} className="fill-fd-secondary" stroke="#16a34a" strokeWidth={2.2} strokeDasharray="6 4" />
        <text x={353} y={142} textAnchor="middle" fontSize={10} fontWeight={700} fill="#16a34a">片上 UB / L1 驻留（零中间 GM 写回）</text>
        <rect x={32} y={148} width={150} height={26} rx={6} fill="#ffedd5" stroke="#ea580c" strokeWidth={1.5} />
        <text x={107} y={165} textAnchor="middle" fontSize={11} fontWeight={700} fill="#9a3412">tmatmul [AIC]</text>
        <line x1={182} y1={161} x2={214} y2={161} className="stroke-fd-muted-foreground" strokeWidth={1.6} markerEnd="url(#lc-arr-fm)" />
        <rect x={218} y={148} width={78} height={26} rx={6} fill="#f3e8ff" stroke="#9333ea" strokeWidth={1.5} />
        <text x={257} y={165} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#6b21a8">tsync #0</text>
        <line x1={296} y1={161} x2={328} y2={161} className="stroke-fd-muted-foreground" strokeWidth={1.6} markerEnd="url(#lc-arr-fm)" />
        <rect x={332} y={148} width={150} height={26} rx={6} fill="#dbeafe" stroke="#2563eb" strokeWidth={1.5} />
        <text x={407} y={165} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1e40af">tadd [AIV]</text>
        <line x1={482} y1={161} x2={514} y2={161} className="stroke-fd-muted-foreground" strokeWidth={1.6} markerEnd="url(#lc-arr-fm)" />
        <rect x={518} y={148} width={154} height={26} rx={6} fill="#dbeafe" stroke="#2563eb" strokeWidth={1.5} />
        <text x={595} y={165} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1e40af">trelu [AIV] (无 sync)</text>
        <line x1={690} y1={155} x2={716} y2={155} className="stroke-fd-muted-foreground" strokeWidth={1.8} markerEnd="url(#lc-arr-fm)" />
        <rect x={720} y={133} width={84} height={44} rx={8} className="fill-fd-secondary" stroke="#16a34a" strokeWidth={2} />
        <text x={762} y={159} textAnchor="middle" fontSize={11} fontWeight={700} className="fill-fd-foreground">GM Out</text>
      </svg>
    </DiagramFrame>
  );
}

export function PyPTODoubleBufferDiagram() {
  return (
    <DiagramFrame title="Ping-Pong 双缓冲时间轴（教学模型：单缓冲 32.25 KiB vs 双缓冲 64.50 KiB）">
      <svg
        viewBox="0 0 820 186"
        className="w-full min-w-[660px] h-auto"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Single buffer */}
        <text x={16} y={24} fontSize={12} fontWeight={800} fill="#dc2626">单缓冲（搬运与计算串行，存在大量气泡 Bubble）</text>
        <text x={16} y={51} fontSize={10.5} fontWeight={700} className="fill-fd-muted-foreground">DMA</text>
        <text x={16} y={76} fontSize={10.5} fontWeight={700} className="fill-fd-muted-foreground">Cube/Vec</text>
        <rect x={80} y={34} width={96} height={22} rx={4} fill="#dbeafe" stroke="#2563eb" strokeWidth={1.5} />
        <text x={128} y={49} textAnchor="middle" fontSize={10} fill="#1e40af" fontWeight={700}>Load T0</text>
        <rect x={180} y={60} width={116} height={22} rx={4} fill="#ffedd5" stroke="#ea580c" strokeWidth={1.5} />
        <text x={238} y={75} textAnchor="middle" fontSize={10} fill="#9a3412" fontWeight={700}>Compute T0</text>
        <rect x={300} y={34} width={96} height={22} rx={4} fill="#dbeafe" stroke="#2563eb" strokeWidth={1.5} />
        <text x={348} y={49} textAnchor="middle" fontSize={10} fill="#1e40af" fontWeight={700}>Load T1</text>
        <rect x={400} y={60} width={116} height={22} rx={4} fill="#ffedd5" stroke="#ea580c" strokeWidth={1.5} />
        <text x={458} y={75} textAnchor="middle" fontSize={10} fill="#9a3412" fontWeight={700}>Compute T1</text>
        <rect x={520} y={34} width={96} height={22} rx={4} fill="#dbeafe" stroke="#2563eb" strokeWidth={1.5} />
        <text x={568} y={49} textAnchor="middle" fontSize={10} fill="#1e40af" fontWeight={700}>Load T2</text>
        <rect x={620} y={60} width={116} height={22} rx={4} fill="#ffedd5" stroke="#ea580c" strokeWidth={1.5} />
        <text x={678} y={75} textAnchor="middle" fontSize={10} fill="#9a3412" fontWeight={700}>Compute T2</text>

        {/* Double buffer */}
        <text x={16} y={114} fontSize={12} fontWeight={800} fill="#16a34a">Ping-Pong 双缓冲（Slot 0 / Slot 1 交替，搬运被计算掩盖）</text>
        <text x={16} y={141} fontSize={10.5} fontWeight={700} className="fill-fd-muted-foreground">DMA</text>
        <text x={16} y={166} fontSize={10.5} fontWeight={700} className="fill-fd-muted-foreground">Cube/Vec</text>
        <rect x={80} y={124} width={96} height={22} rx={4} fill="#dbeafe" stroke="#2563eb" strokeWidth={1.5} />
        <text x={128} y={139} textAnchor="middle" fontSize={10} fill="#1e40af" fontWeight={700}>Load T0 [S0]</text>
        <rect x={180} y={124} width={116} height={22} rx={4} fill="#dcfce7" stroke="#16a34a" strokeWidth={1.5} />
        <text x={238} y={139} textAnchor="middle" fontSize={10} fill="#166534" fontWeight={700}>Load T1 [S1]</text>
        <rect x={180} y={150} width={116} height={22} rx={4} fill="#ffedd5" stroke="#ea580c" strokeWidth={1.5} />
        <text x={238} y={165} textAnchor="middle" fontSize={10} fill="#9a3412" fontWeight={700}>Compute T0 [S0]</text>
        <rect x={300} y={124} width={116} height={22} rx={4} fill="#dbeafe" stroke="#2563eb" strokeWidth={1.5} />
        <text x={358} y={139} textAnchor="middle" fontSize={10} fill="#1e40af" fontWeight={700}>Load T2 [S0]</text>
        <rect x={300} y={150} width={116} height={22} rx={4} fill="#ffedd5" stroke="#ea580c" strokeWidth={1.5} />
        <text x={358} y={165} textAnchor="middle" fontSize={10} fill="#9a3412" fontWeight={700}>Compute T1 [S1]</text>
        <rect x={420} y={150} width={116} height={22} rx={4} fill="#ffedd5" stroke="#ea580c" strokeWidth={1.5} />
        <text x={478} y={165} textAnchor="middle" fontSize={10} fill="#9a3412" fontWeight={700}>Compute T2 [S0]</text>
        <text x={556} y={165} fontSize={11} fontWeight={700} fill="#16a34a">← 稳态总耗时显著缩短</text>
      </svg>
    </DiagramFrame>
  );
}

export function FlashAttentionMemoryDiagram() {
  return (
    <DiagramFrame title="中间内存对比（S=256, D=64, Br=Bc=32）：Naive O(S²) vs FlashAttention O(Br·Bc)">
      <svg viewBox="0 0 820 164" className="w-full min-w-[660px] h-auto" xmlns="http://www.w3.org/2000/svg">
        <text x={16} y={26} fontSize={12} fontWeight={800} fill="#dc2626">Naive Attention：512.00 KiB 堆缓冲（scores 256 KiB + probs 256 KiB）</text>
        <rect x={16} y={38} width={620} height={36} rx={8} fill="#fee2e2" stroke="#dc2626" strokeWidth={2} />
        <text x={326} y={61} textAnchor="middle" fontSize={12} fontWeight={700} fill="#991b1b">memref&lt;256x256xf32&gt; × 2 = 512 KiB (随序列长度 S² 爆炸)</text>
        <text x={652} y={61} fontSize={12} fontWeight={800} fill="#dc2626">2.470 ms</text>

        <text x={16} y={104} fontSize={12} fontWeight={800} fill="#16a34a">FlashAttention：12.25 KiB 片上栈缓冲（压缩 41.8×，零 S×S 矩阵！）</text>
        <rect x={16} y={116} width={22} height={36} rx={5} fill="#dcfce7" stroke="#16a34a" strokeWidth={2} />
        <text x={52} y={139} fontSize={11.5} fontWeight={700} className="fill-fd-foreground">s_tile (4 KiB) + o_tile (8 KiB) + m_i (128 B) + l_i (128 B) = 12.25 KiB</text>
        <text x={652} y={139} fontSize={12} fontWeight={800} fill="#16a34a">1.927 ms (1.28×)</text>
      </svg>
    </DiagramFrame>
  );
}

export function OnlineSoftmaxStateDiagram() {
  const steps = [
    { label: 'Step 1', title: 'm_new = max(m_old, max(S_ij))', sub: '更新当前行最大值', color: '#2563eb' },
    { label: 'Step 2', title: 'α = exp(m_old − m_new)', sub: '旧结果的修正系数', color: '#9333ea' },
    { label: 'Step 3', title: 'l_new = l_old·α + sum(exp(S_ij−m_new))', sub: '在线更新分母', color: '#ea580c' },
    { label: 'Step 4', title: 'O_i = O_i·α + P_ij @ V_j', sub: '流式累积，最后除 l_i', color: '#16a34a' },
  ];
  return (
    <DiagramFrame title="Online Softmax 跨 Tile 状态递推（每遍历一个 K/V 块更新一次）">
      <svg viewBox="0 0 880 112" className="w-full min-w-[700px] h-auto" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="lc-arr-fa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-fd-muted-foreground" />
          </marker>
        </defs>
        {steps.map((s, i) => {
          const x = 8 + i * 218;
          return (
            <g key={s.label}>
              <rect x={x} y={14} width={200} height={84} rx={12} className="fill-fd-secondary" stroke={s.color} strokeWidth={2} />
              <text x={x + 100} y={36} textAnchor="middle" fontSize={11} fontWeight={800} fill={s.color} fontFamily="monospace">{s.label}</text>
              <text x={x + 100} y={59} textAnchor="middle" fontSize={11} fontWeight={700} className="fill-fd-foreground" fontFamily="monospace">{s.title}</text>
              <text x={x + 100} y={81} textAnchor="middle" fontSize={10.5} className="fill-fd-muted-foreground">{s.sub}</text>
              {i < steps.length - 1 && (
                <line x1={x + 200} y1={56} x2={x + 216} y2={56} className="stroke-fd-muted-foreground" strokeWidth={2} markerEnd="url(#lc-arr-fa)" />
              )}
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}

export function TransformScheduleDiagram() {
  return (
    <DiagramFrame title="MLIR Transform Dialect：算法 IR 与调度 IR 完全解耦（无需重编 C++ Pass）">
      <svg viewBox="0 0 820 154" className="w-full min-w-[660px] h-auto" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="lc-arr-tr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-fd-muted-foreground" />
          </marker>
        </defs>
        <rect x={18} y={18} width={220} height={52} rx={10} className="fill-fd-secondary" stroke="#2563eb" strokeWidth={2} />
        <text x={128} y={40} textAnchor="middle" fontSize={12} fontWeight={800} fill="#2563eb">Payload IR（算什么）</text>
        <text x={128} y={58} textAnchor="middle" fontSize={10.5} className="fill-fd-muted-foreground">linalg.matmul (256×256)</text>

        <rect x={18} y={84} width={220} height={52} rx={10} className="fill-fd-secondary" stroke="#ea580c" strokeWidth={2} />
        <text x={128} y={106} textAnchor="middle" fontSize={12} fontWeight={800} fill="#ea580c">Transform IR（怎么跑）</text>
        <text x={128} y={124} textAnchor="middle" fontSize={10.5} className="fill-fd-muted-foreground">tile [32,32,32] + interchange [0,2,1]</text>

        <line x1={238} y1={44} x2={316} y2={70} className="stroke-fd-muted-foreground" strokeWidth={2} markerEnd="url(#lc-arr-tr)" />
        <line x1={238} y1={110} x2={316} y2={84} className="stroke-fd-muted-foreground" strokeWidth={2} markerEnd="url(#lc-arr-tr)" />

        <rect x={320} y={42} width={210} height={70} rx={12} className="fill-fd-secondary" stroke="#9333ea" strokeWidth={2} />
        <text x={425} y={70} textAnchor="middle" fontSize={12} fontWeight={800} fill="#9333ea">--transform-interpreter</text>
        <text x={425} y={92} textAnchor="middle" fontSize={10.5} className="fill-fd-muted-foreground">解释执行调度剧本</text>

        <line x1={530} y1={77} x2={588} y2={77} className="stroke-fd-muted-foreground" strokeWidth={2} markerEnd="url(#lc-arr-tr)" />

        <rect x={592} y={32} width={210} height={90} rx={12} className="fill-fd-secondary" stroke="#16a34a" strokeWidth={2} />
        <text x={697} y={58} textAnchor="middle" fontSize={12} fontWeight={800} fill="#16a34a">32×32×32 分块 i-k-j</text>
        <text x={697} y={80} textAnchor="middle" fontSize={11} className="fill-fd-foreground">8.865 ms → 1.141 ms</text>
        <text x={697} y={102} textAnchor="middle" fontSize={12} fontWeight={800} fill="#16a34a">实测 7.77× 加速</text>
      </svg>
    </DiagramFrame>
  );
}

export function VectorAvx2LaneDiagram() {
  return (
    <DiagramFrame title="AVX2 256-bit 向量寄存器（%ymm）：vector&lt;8xf32&gt; 一条 vfmadd231ps 同时算 8 个 float">
      <svg viewBox="0 0 820 144" className="w-full min-w-[660px] h-auto" xmlns="http://www.w3.org/2000/svg">
        <text x={16} y={24} fontSize={11} fontWeight={800} fill="#ea580c">a_vec = vector.broadcast A[i, k] → %ymm4</text>
        {Array.from({ length: 8 }).map((_, i) => (
          <g key={`a-${i}`}>
            <rect x={16 + i * 98} y={32} width={92} height={26} rx={5} fill="#ffedd5" stroke="#ea580c" strokeWidth={1.4} />
            <text x={62 + i * 98} y={49} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#9a3412" fontFamily="monospace">a</text>
          </g>
        ))}
        <text x={16} y={78} fontSize={11} fontWeight={800} fill="#2563eb">b_vec = vector.load B[k, j..j+7] → memory</text>
        {Array.from({ length: 8 }).map((_, i) => (
          <g key={`b-${i}`}>
            <rect x={16 + i * 98} y={86} width={92} height={26} rx={5} fill="#dbeafe" stroke="#2563eb" strokeWidth={1.4} />
            <text x={62 + i * 98} y={103} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#1e40af" fontFamily="monospace">b[{i}]</text>
          </g>
        ))}
        <text x={410} y={134} textAnchor="middle" fontSize={11.5} fontWeight={800} fill="#16a34a">
          vfmadd231ps (%rdi), %ymm4, %ymm0  ⇒  C[i, j..j+7] += a × B[k, j..j+7]  (1 条指令 = 8 次乘 + 8 次加)
        </text>
      </svg>
    </DiagramFrame>
  );
}

export function QuantPipelineDiagram() {
  const nodes = [
    { top: 'FP32', title: 'QuantMLP 校准', sub: 's = max(|x|) / 127', color: '#2563eb' },
    { top: 'Quant', title: 'INT8 权重', sub: '192 → 48 KiB (4×)', color: '#16a34a' },
    { top: 'MLIR', title: 'i8 → i32 GEMM', sub: 'extsi + muli + addi', color: '#ea580c' },
    { top: 'Rescale', title: 'Dequant + ReLU', sub: 'm = s_x · s_w', color: '#9333ea' },
    { top: 'Verify', title: 'cosine = 0.99987', sub: 'CPU 1.20× 加速', color: '#dc2626' },
  ];
  return (
    <DiagramFrame title="mini-quant-compiler：对称 per-tensor INT8 PTQ 量化全链路">
      <svg viewBox="0 0 880 112" className="w-full min-w-[700px] h-auto" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="lc-arr-q" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-fd-muted-foreground" />
          </marker>
        </defs>
        {nodes.map((n, i) => {
          const x = 8 + i * 174;
          return (
            <g key={n.title}>
              <rect x={x} y={14} width={156} height={84} rx={12} className="fill-fd-secondary" stroke={n.color} strokeWidth={2} />
              <text x={x + 78} y={36} textAnchor="middle" fontSize={11} fontWeight={800} fill={n.color} fontFamily="monospace">{n.top}</text>
              <text x={x + 78} y={59} textAnchor="middle" fontSize={12.5} fontWeight={700} className="fill-fd-foreground">{n.title}</text>
              <text x={x + 78} y={81} textAnchor="middle" fontSize={10.5} className="fill-fd-muted-foreground">{n.sub}</text>
              {i < nodes.length - 1 && (
                <line x1={x + 156} y1={56} x2={x + 172} y2={56} className="stroke-fd-muted-foreground" strokeWidth={2} markerEnd="url(#lc-arr-q)" />
              )}
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}

export function Int8GemmAccumDiagram() {
  return (
    <DiagramFrame title="为什么 INT8 矩阵乘必须用 INT32 累加？（防溢出与精度保护）">
      <svg viewBox="0 0 820 130" className="w-full min-w-[660px] h-auto" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="lc-arr-qa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-fd-muted-foreground" />
          </marker>
        </defs>
        <rect x={16} y={24} width={132} height={80} rx={10} fill="#dbeafe" stroke="#2563eb" strokeWidth={2} />
        <text x={82} y={56} textAnchor="middle" fontSize={12.5} fontWeight={800} fill="#1e40af" fontFamily="monospace">Xq, Wq : i8</text>
        <text x={82} y={78} textAnchor="middle" fontSize={10.5} fill="#1e40af">[-127, 127]</text>
        <line x1={148} y1={64} x2={178} y2={64} className="stroke-fd-muted-foreground" strokeWidth={2} markerEnd="url(#lc-arr-qa)" />
        <rect x={182} y={24} width={160} height={80} rx={10} fill="#ffedd5" stroke="#ea580c" strokeWidth={2} />
        <text x={262} y={54} textAnchor="middle" fontSize={12} fontWeight={800} fill="#9a3412" fontFamily="monospace">arith.extsi</text>
        <text x={262} y={76} textAnchor="middle" fontSize={10.5} fill="#9a3412">i8 → i32 无损扩位</text>
        <line x1={342} y1={64} x2={372} y2={64} className="stroke-fd-muted-foreground" strokeWidth={2} markerEnd="url(#lc-arr-qa)" />
        <rect x={376} y={24} width={180} height={80} rx={10} fill="#dcfce7" stroke="#16a34a" strokeWidth={2} />
        <text x={466} y={54} textAnchor="middle" fontSize={12} fontWeight={800} fill="#166534" fontFamily="monospace">muli + addi : i32</text>
        <text x={466} y={76} textAnchor="middle" fontSize={10.5} fill="#166534">累加器最大 ±2.1×10⁹</text>
        <line x1={556} y1={64} x2={586} y2={64} className="stroke-fd-muted-foreground" strokeWidth={2} markerEnd="url(#lc-arr-qa)" />
        <rect x={590} y={24} width={214} height={80} rx={10} fill="#f3e8ff" stroke="#9333ea" strokeWidth={2} />
        <text x={697} y={54} textAnchor="middle" fontSize={12} fontWeight={800} fill="#6b21a8" fontFamily="monospace">sitofp × (s_x·s_w)</text>
        <text x={697} y={76} textAnchor="middle" fontSize={10.5} fill="#6b21a8">+ bias → ReLU → 重定量 i8</text>
      </svg>
    </DiagramFrame>
  );
}
