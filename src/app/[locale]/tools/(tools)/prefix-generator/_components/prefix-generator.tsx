"use client"

import React from "react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { CanvasStage } from "./canvas-stage"
import { clampBrushSize } from "../_lib/editor-storage"
import { EditorToolbar } from "./editor-toolbar"
import { ImagePickerDialog } from "./image-picker-dialog"
import { LayerInspector } from "./layer-inspector"
import { LayersPanel } from "./layers-panel"
import { ShortcutsDialog } from "./shortcuts-dialog"
import { TemplatePickerDialog } from "./template-picker-dialog"
import { usePrefixEditor } from "../_lib/use-prefix-editor"

export default function PrefixGenerator() {
  const {
    masterCanvasRef,
    importJsonInputRef,
    doc,
    selectedLayerId,
    selectedLayer,
    selectedBounds,
    activeTool,
    brushColor,
    brushSize,
    renderSnapshot,
    canUndo,
    canRedo,
    imagePickerOpen,
    templatePickerOpen,
    shortcutsOpen,
    setSelectedLayerId,
    setActiveTool,
    setBrushColor,
    setBrushSize,
    setImagePickerOpen,
    setTemplatePickerOpen,
    setShortcutsOpen,
    openImagePicker,
    commitDocument,
    handleUndo,
    handleRedo,
    updateLayerLive,
    updateLayerCommitted,
    handleAddTextLayer,
    handleAddRectLayer,
    handleAddPixelLayer,
    insertOrReplaceImage,
    handleUploadImageFile,
    handleDropOrPasteImage,
    handlePaintPixels,
    handleFloodFill,
    handlePickColor,
    handleMoveLayer,
    handleReorderLayer,
    handleDuplicateLayer,
    handleDeleteLayer,
    handleToggleVisible,
    handleToggleLocked,
    handleAlignLayer,
    handleCenterLayer,
    handleClearPixelLayer,
    handleFlipPixelLayer,
    handleResizeCanvas,
    handleSnapCanvasTo8px,
    handleTrimCanvas,
    handleApplyTemplate,
    handleDownloadPng,
    handleCopyPng,
    handleExportProject,
    handleImportProject,
    handleReset,
  } = usePrefixEditor()

  return (
    <TooltipProvider delay={250}>
      <div className="flex w-full flex-col gap-3">
        <canvas ref={masterCanvasRef} className="hidden" />
        <input
          ref={importJsonInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={handleImportProject}
        />

        <EditorToolbar
          activeTool={activeTool}
          brushColor={brushColor}
          brushSize={brushSize}
          canvasWidth={doc.width}
          canvasHeight={doc.height}
          isCanvasSelected={selectedLayerId === null}
          canUndo={canUndo}
          canRedo={canRedo}
          onSelectTool={setActiveTool}
          onBrushColorChange={setBrushColor}
          onBrushSizeChange={(size) => setBrushSize(clampBrushSize(size))}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onOpenCanvasSettings={() => setSelectedLayerId(null)}
          onOpenTemplates={() => setTemplatePickerOpen(true)}
          onExportProject={handleExportProject}
          onImportProjectClick={() => importJsonInputRef.current?.click()}
          onReset={handleReset}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onDownloadPng={handleDownloadPng}
          onCopyPng={handleCopyPng}
        />

        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[216px_minmax(0,1fr)_272px]">
          <LayersPanel
            layers={doc.layers}
            selectedLayerId={selectedLayerId}
            onSelectLayer={setSelectedLayerId}
            onAddTextLayer={handleAddTextLayer}
            onAddRectLayer={handleAddRectLayer}
            onOpenImagePicker={() => openImagePicker("add")}
            onAddPixelLayer={handleAddPixelLayer}
            onToggleVisible={handleToggleVisible}
            onToggleLocked={handleToggleLocked}
            onRenameLayer={(id, name) => updateLayerCommitted(id, { name })}
            onMoveLayer={handleMoveLayer}
            onReorderLayer={handleReorderLayer}
            onDuplicateLayer={handleDuplicateLayer}
            onDeleteLayer={handleDeleteLayer}
            onCenterLayer={handleCenterLayer}
          />

          <CanvasStage
            doc={doc}
            selectedLayerId={selectedLayerId}
            activeTool={activeTool}
            brushColor={brushColor}
            brushSize={brushSize}
            canUndo={canUndo}
            canRedo={canRedo}
            masterCanvasRef={masterCanvasRef}
            boundsMap={renderSnapshot.boundsMap}
            rasterMap={renderSnapshot.rasterMap}
            renderVersion={renderSnapshot.version}
            onSelectLayer={setSelectedLayerId}
            onUpdateLayerLive={updateLayerLive}
            onCommitDocument={commitDocument}
            onPaintPixels={handlePaintPixels}
            onFloodFill={handleFloodFill}
            onPickColor={handlePickColor}
            onDropImageFile={handleDropOrPasteImage}
            onAddTextLayer={handleAddTextLayer}
            onAddRectLayer={handleAddRectLayer}
            onOpenImagePicker={() => openImagePicker("add")}
            onAddPixelLayer={handleAddPixelLayer}
            onDuplicateLayer={handleDuplicateLayer}
            onDeleteLayer={handleDeleteLayer}
            onMoveLayer={handleMoveLayer}
            onToggleVisible={handleToggleVisible}
            onToggleLocked={handleToggleLocked}
            onAlignLayer={handleAlignLayer}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onTrimCanvas={handleTrimCanvas}
            onCopyPng={handleCopyPng}
            onDownloadPng={handleDownloadPng}
          />

          <LayerInspector
            doc={doc}
            selectedLayer={selectedLayer}
            selectedBounds={selectedBounds}
            brushColor={brushColor}
            brushSize={brushSize}
            onBrushColorChange={setBrushColor}
            onBrushSizeChange={(size) => setBrushSize(clampBrushSize(size))}
            onUpdateLayer={updateLayerCommitted}
            onAlignLayer={handleAlignLayer}
            onReplaceImage={() => openImagePicker("replace")}
            onClearPixelLayer={handleClearPixelLayer}
            onFlipPixelLayer={handleFlipPixelLayer}
            onResizeCanvas={handleResizeCanvas}
            onSnapCanvasTo8px={handleSnapCanvasTo8px}
            onTrimCanvas={handleTrimCanvas}
          />
        </div>

        <ImagePickerDialog
          open={imagePickerOpen}
          onOpenChange={setImagePickerOpen}
          onSelectImage={insertOrReplaceImage}
          onUploadFile={handleUploadImageFile}
        />

        <TemplatePickerDialog
          open={templatePickerOpen}
          onOpenChange={setTemplatePickerOpen}
          onSelectTemplate={handleApplyTemplate}
        />

        <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      </div>
    </TooltipProvider>
  )
}
