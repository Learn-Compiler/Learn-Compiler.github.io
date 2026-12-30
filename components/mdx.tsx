import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import { Accordion, Accordions } from 'fumadocs-ui/components/accordion';
import type { MDXComponents } from 'mdx/types';
import {
  LearningRoadmapDiagram,
  LoweringPipelineDiagram,
  NestedIrDiagram,
  ValueHierarchyDiagram,
  ModelCompilerPipelineDiagram,
  FrontendBridgeDiagram,
  MemRefAbiDiagram,
  PyPTOArchitectureDiagram,
  PyPTOFusionMemoryDiagram,
  PyPTODoubleBufferDiagram,
  FlashAttentionMemoryDiagram,
  OnlineSoftmaxStateDiagram,
  TransformScheduleDiagram,
  VectorAvx2LaneDiagram,
  QuantPipelineDiagram,
  Int8GemmAccumDiagram,
} from './diagrams';
import { SeriesCatalog } from './series-catalog';

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Tab,
    Tabs,
    Accordion,
    Accordions,
    LearningRoadmapDiagram,
    LoweringPipelineDiagram,
    NestedIrDiagram,
    ValueHierarchyDiagram,
    ModelCompilerPipelineDiagram,
    FrontendBridgeDiagram,
    MemRefAbiDiagram,
    PyPTOArchitectureDiagram,
    PyPTOFusionMemoryDiagram,
    PyPTODoubleBufferDiagram,
    FlashAttentionMemoryDiagram,
    OnlineSoftmaxStateDiagram,
    TransformScheduleDiagram,
    VectorAvx2LaneDiagram,
    QuantPipelineDiagram,
    Int8GemmAccumDiagram,
    SeriesCatalog,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
