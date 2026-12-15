import React, { useState } from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import { api } from '../services/api';
import { PrescriptionScanResult, Medicine } from '../types';
import {
  ScanLine,
  Sparkles,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShoppingCart,
  FileText,
  RefreshCw,
  User,
  Calendar,
  Check,
  Pill,
  AlertCircle,
  X,
  Edit3,
  Key,
  Plus
} from 'lucide-react';

interface PrescriptionScannerProps {
  setActiveTab: (tab: string) => void;
}

export const PrescriptionScanner: React.FC<PrescriptionScannerProps> = ({ setActiveTab }) => {
  const { medicines, cart, addMultipleToCart, formatCurrency, showToast } = usePharmacy();

  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem('gemini_api_key') || '');
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<PrescriptionScanResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [rawOcrText, setRawOcrText] = useState<string>('');
  const [isEditingRawText, setIsEditingRawText] = useState(false);
  const [replaceExistingCart, setReplaceExistingCart] = useState(true);
  const [quickMedFilter, setQuickMedFilter] = useState('');

  const handleSaveApiKey = (val: string) => {
    const trimmed = val.trim();
    setApiKey(trimmed);
    if (trimmed) {
      localStorage.setItem('gemini_api_key', trimmed);
      showToast('Gemini Vision AI key saved (will be used for cursive handwriting).', 'success');
    } else {
      localStorage.removeItem('gemini_api_key');
      showToast('API key cleared. Using built-in local OCR.', 'info');
    }
    setShowKeyBox(false);
  };

  const handleAppendCatalogMed = (med: Medicine) => {
    const line = `Tab. ${med.name} ${med.strength} - 1 OD`;
    setRawOcrText(prev => (prev ? `${prev.trim()}\n${line}` : line));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedImage(file);
      setImagePreviewUrl(URL.createObjectURL(file));
      setScanResult(null);
      setScanError(null);
      setRawOcrText('');
      setIsEditingRawText(false);
      showToast(`Loaded prescription image: ${file.name}`, 'info');
    }
  };

  const handleClearImage = () => {
    setUploadedImage(null);
    setImagePreviewUrl(null);
    setScanResult(null);
    setScanError(null);
    setRawOcrText('');
    setIsEditingRawText(false);
  };

  const runScan = async (rawOverride?: string) => {
    if (!rawOverride && !uploadedImage) {
      showToast('Please upload a prescription image first.', 'warning');
      return;
    }

    setIsScanning(true);
    setScanError(null);
    if (!rawOverride) {
      setScanResult(null);
    }

    try {
      let base64 = '';
      if (!rawOverride && uploadedImage) {
        const reader = new FileReader();
        base64 = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(uploadedImage);
        });
      }

      const result = await api.scanPrescription(
        rawOverride
          ? { rawTextOverride: rawOverride }
          : { imageBase64: base64, apiKey: apiKey || undefined }
      );

      const r = result as any;
      if (r.rawText !== undefined) {
        setRawOcrText(r.rawText || '');
      }

      if (r.error) {
        setScanError(r.message || 'Could not extract prescription text.');
        if (r.rawText) {
          setIsEditingRawText(true);
        }
        setScanResult(null);
      } else {
        setScanResult(result);
        setIsEditingRawText(false);
        showToast(
          `OCR extracted ${result.extractedMedicines.length} medicine(s) from prescription.`,
          'success'
        );
      }
    } catch (err: any) {
      setScanError(
        err?.message ||
          'Could not connect to OCR backend on port 5000. Please make sure Python backend is running.'
      );
    } finally {
      setIsScanning(false);
    }
  };

  const toggleSelectMedicine = (index: number) => {
    if (!scanResult) return;
    const updated = [...scanResult.extractedMedicines];
    updated[index].selectedForCart = !updated[index].selectedForCart;
    setScanResult({ ...scanResult, extractedMedicines: updated });
  };

  const handleSubstituteMedicine = (matchIndex: number, alternative: Medicine) => {
    if (!scanResult) return;
    const updated = [...scanResult.extractedMedicines];
    updated[matchIndex] = {
      ...updated[matchIndex],
      matchedMedicine: alternative,
      isAvailable: alternative.totalStock > 0,
      availableStock: alternative.totalStock,
      selectedForCart: alternative.totalStock > 0,
      matchConfidence: 88
    };
    setScanResult({ ...scanResult, extractedMedicines: updated });
    showToast(`Substituted with: ${alternative.name}`, 'success');
  };

  const handleAddApprovedToCart = async () => {
    if (!scanResult) return;
    const selectedItems = scanResult.extractedMedicines
      .filter(item => item.selectedForCart && item.matchedMedicine && item.isAvailable)
      .map(item => ({
        medicine: item.matchedMedicine as Medicine,
        prescribedName: `${item.detectedName}${item.dosage && item.dosage !== 'As prescribed' ? ' ' + item.dosage : ''}`
      }));

    if (selectedItems.length === 0) {
      showToast('No in-stock medicines selected to transfer.', 'warning');
      return;
    }

    const { added, failed } = await addMultipleToCart(selectedItems, replaceExistingCart);

    if (added > 0 && failed.length === 0) {
      showToast(`Transferred ${added} matched medicine(s) to POS cart.`, 'success');
      setActiveTab('pos');
    } else if (added > 0 && failed.length > 0) {
      showToast(`Transferred ${added} item(s). Expired/unavailable skipped: ${failed.join(', ')}`, 'warning');
      setActiveTab('pos');
    } else {
      showToast(`Could not transfer: ${failed.join(', ')} (batches expired or out of stock).`, 'error');
    }
  };

  return (
    <div className="p-6 space-y-6">

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-emerald-950 p-6 rounded-2xl text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Real Image OCR &bull; Prescription Text Extractor</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight">Prescription Scanner</h2>
            <p className="text-slate-300 text-xs mt-1 max-w-xl">
              Upload any prescription photo. Real OCR reads the text directly from your image, parses prescribed medicines, and checks live inventory availability.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/20 border border-emerald-400/30 rounded-xl text-emerald-300 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{apiKey ? 'Gemini Vision + Local OCR' : 'Direct Local OCR Active'}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowKeyBox(v => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-medium text-white transition"
              title="Optional: Add Gemini API key for messy cursive doctor handwriting"
            >
              <Key className="w-3.5 h-3.5" />
              <span>{apiKey ? 'AI Key Set' : 'AI Handwriting Key'}</span>
            </button>
          </div>
        </div>

        {showKeyBox && (
          <div className="mt-4 p-3.5 rounded-xl bg-slate-900/70 border border-teal-500/30 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-teal-200">
                Optional Gemini Vision API Key (Recommended for cursive doctor handwriting)
              </span>
              <span className="text-[10px] text-slate-400">Uses gemini-2.5-flash &bull; Printed slips work without a key</span>
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="Paste Gemini API key (AIza...)"
                className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-teal-400"
              />
              <button
                type="button"
                onClick={() => handleSaveApiKey(apiKey)}
                className="px-3.5 py-1.5 bg-[#10847E] hover:bg-[#0d7068] text-white font-semibold rounded-lg transition"
              >
                Save
              </button>
              {apiKey && (
                <button
                  type="button"
                  onClick={() => handleSaveApiKey('')}
                  className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg transition"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left: Upload & Preview (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-900 flex items-center space-x-1.5">
              <FileText className="w-4 h-4 text-[#10847E]" />
              <span>Upload Prescription</span>
            </h3>

            <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-200 hover:border-[#10847E] rounded-xl cursor-pointer bg-slate-50 hover:bg-[#E8F7F3]/40 transition">
              <Upload className="w-7 h-7 text-slate-400 mb-2" />
              <span className="text-xs font-semibold text-slate-700">Click to upload prescription photo</span>
              <span className="text-[10px] text-slate-400 mt-1">Supports camera photos, JPG, PNG, WebP</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>

            {imagePreviewUrl && (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-[4/3] flex items-center justify-center">
                <img src={imagePreviewUrl} alt="Prescription preview" className="w-full h-full object-contain" />
                <button
                  onClick={handleClearImage}
                  className="absolute top-2 right-2 p-1 bg-slate-900/70 hover:bg-red-600 text-white rounded-full transition"
                  title="Remove image"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <div className="absolute bottom-2 left-2 right-2 bg-slate-900/80 backdrop-blur-sm px-2.5 py-1 rounded-lg text-white text-[11px] flex items-center justify-between">
                  <span className="truncate max-w-[200px]">{uploadedImage?.name || 'Prescription photo'}</span>
                  <span className="text-emerald-400 font-semibold text-[10px]">Ready to scan</span>
                </div>
              </div>
            )}

            <button
              onClick={() => runScan()}
              disabled={isScanning || !imagePreviewUrl}
              className={`w-full py-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 shadow-md ${
                isScanning
                  ? 'bg-slate-300 text-slate-600 cursor-wait'
                  : !imagePreviewUrl
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-[#10847E] hover:bg-[#0d7068] text-white shadow-emerald-900/20'
              }`}
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Extracting Text via OCR…</span>
                </>
              ) : (
                <>
                  <ScanLine className="w-4 h-4" />
                  <span>Extract Text &amp; Scan Prescription</span>
                </>
              )}
            </button>

            {!imagePreviewUrl && (
              <p className="text-[11px] text-slate-400 text-center">Upload a prescription image above to extract text</p>
            )}
          </div>
        </div>

        {/* Right: OCR Text + Results (7 cols) */}
        <div className="lg:col-span-7 space-y-4">

          {scanError && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-800">OCR Scan Notice</p>
                <p className="text-xs text-red-600 mt-1">{scanError}</p>
              </div>
            </div>
          )}

          {/* Raw Extracted OCR Text Box (shown whenever OCR ran or user is editing) */}
          {(rawOcrText || isEditingRawText) && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#10847E]" />
                  <span>Extracted Raw OCR Text</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsEditingRawText(v => !v)}
                  className="text-[11px] font-semibold text-[#10847E] hover:underline flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>{isEditingRawText ? 'Hide Editor' : 'Correct / Re-parse Text'}</span>
                </button>
              </div>

              {isEditingRawText ? (
                <div className="space-y-3">
                  <textarea
                    rows={5}
                    value={rawOcrText}
                    onChange={e => setRawOcrText(e.target.value)}
                    className="w-full p-2.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-[#10847E]"
                    placeholder="Type or edit medicine lines (e.g. 1. Tab. Cetirizine 10mg - 1 OD)..."
                  />

                  {/* Quick-insert helper for unreadable cursive scribbles */}
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-600">
                        Quick-add from catalog (if handwriting is unclear):
                      </span>
                      <input
                        type="text"
                        value={quickMedFilter}
                        onChange={e => setQuickMedFilter(e.target.value)}
                        placeholder="Filter catalog..."
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white w-40 focus:outline-none focus:border-[#10847E]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                      {medicines
                        .filter(m =>
                          !quickMedFilter.trim() ||
                          m.name.toLowerCase().includes(quickMedFilter.toLowerCase()) ||
                          m.genericName.toLowerCase().includes(quickMedFilter.toLowerCase())
                        )
                        .slice(0, 8)
                        .map(m => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleAppendCatalogMed(m)}
                            className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#10847E] hover:bg-[#E8F7F3] text-[11px] text-slate-700 font-medium flex items-center gap-1 transition"
                          >
                            <Plus className="w-3 h-3 text-[#10847E]" />
                            <span>{m.name}</span>
                          </button>
                        ))}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => runScan(rawOcrText)}
                      disabled={isScanning || !rawOcrText.trim()}
                      className="px-3.5 py-1.5 bg-[#10847E] hover:bg-[#0d7068] text-white text-xs font-semibold rounded-lg transition flex items-center gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                      <span>Re-parse &amp; Match Inventory</span>
                    </button>
                  </div>
                </div>
              ) : (
                <pre className="text-[11px] font-mono text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 whitespace-pre-wrap max-h-32 overflow-y-auto">
                  {rawOcrText}
                </pre>
              )}
            </div>
          )}

          {scanResult ? (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-5 animate-in fade-in duration-300">

              {/* Patient Info Banner */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-bold text-slate-900">OCR Scan Completed</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    Reconciled with Stock
                  </span>
                </div>
                <div className="flex items-center gap-4 text-slate-500">
                  {scanResult.patientName && (
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-semibold text-slate-800">{scanResult.patientName}</span>
                    </div>
                  )}
                  {scanResult.prescriptionDate && (
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{scanResult.prescriptionDate}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Extracted Medicines List */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-sm text-slate-900 flex items-center space-x-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Extracted Medicines ({scanResult.extractedMedicines.length})</span>
                  </h4>
                  <span className="text-xs text-slate-500">
                    {scanResult.extractedMedicines.filter(m => m.isAvailable).length} in stock &bull;{' '}
                    <span className="text-rose-600 font-bold">
                      {scanResult.extractedMedicines.filter(m => !m.isAvailable).length} not in stock
                    </span>
                  </span>
                </div>

                <div className="space-y-3">
                  {scanResult.extractedMedicines.map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border transition ${
                        item.isAvailable
                          ? 'bg-white border-slate-200 hover:border-emerald-300'
                          : 'bg-rose-50/40 border-rose-200'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleSelectMedicine(idx)}
                          disabled={!item.isAvailable}
                          className={`mt-1 w-5 h-5 rounded-md flex items-center justify-center border transition flex-shrink-0 ${
                            item.selectedForCart && item.isAvailable
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : item.isAvailable
                              ? 'bg-white border-slate-300 text-transparent hover:border-emerald-400'
                              : 'bg-slate-100 border-slate-200 text-transparent cursor-not-allowed'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </button>

                        <div className="flex-1 space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                              {item.extractedText}
                            </span>
                            <span className="text-[10px] text-slate-400">{item.matchConfidence}% confidence</span>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900">
                              {item.detectedName}
                            </span>
                            {item.matchedMedicine && item.matchedMedicine.name.toLowerCase() !== item.detectedName.toLowerCase() && (
                              <span className="px-2 py-0.5 rounded bg-teal-50 text-[#10847E] text-[10px] font-semibold border border-teal-200">
                                Catalog: {item.matchedMedicine.name}
                              </span>
                            )}
                            <span className="text-xs text-slate-500">
                              &bull; {item.dosage} &bull; {item.frequency} &bull; {item.duration}
                            </span>
                          </div>

                          {item.isAvailable ? (
                            <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                IN STOCK &bull; {formatCurrency(item.matchedMedicine?.price || 0)}
                              </span>
                              <span>{item.availableStock} units in inventory &bull; Shelf: {item.matchedMedicine?.locationRack}</span>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-xs text-rose-700">
                                <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold uppercase">
                                  {item.matchedMedicine ? 'Out of Stock' : 'Not in Inventory Catalog'}
                                </span>
                                <span>Flagged for Pharmacist Review</span>
                              </div>
                              {item.suggestedAlternatives && item.suggestedAlternatives.length > 0 && (
                                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs">
                                  <p className="text-[10px] font-bold text-amber-900 mb-1.5 uppercase tracking-wider">
                                    Available In-Stock Alternatives:
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {item.suggestedAlternatives.map(alt => (
                                      <button
                                        key={alt.id}
                                        onClick={() => handleSubstituteMedicine(idx, alt)}
                                        className="px-2 py-1 rounded-lg bg-white border border-amber-300 hover:bg-emerald-50 hover:border-emerald-500 text-slate-800 text-[11px] font-medium transition flex items-center gap-1 shadow-xs"
                                      >
                                        <Pill className="w-3 h-3 text-emerald-600" />
                                        <span>{alt.name} ({alt.totalStock} left &bull; {formatCurrency(alt.price)})</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Bar */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs text-slate-600">
                    {(() => {
                      const readyItems = scanResult.extractedMedicines.filter(
                        m => m.selectedForCart && m.matchedMedicine && m.isAvailable
                      );
                      if (readyItems.length === 0) {
                        return <span>No matched in-stock items selected.</span>;
                      }
                      return (
                        <span>
                          <strong>{readyItems.length} item(s) to transfer:</strong>{' '}
                          {readyItems.map(r => r.matchedMedicine!.name).join(', ')}
                        </span>
                      );
                    })()}
                  </div>

                  {cart.length > 0 && (
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={replaceExistingCart}
                        onChange={e => setReplaceExistingCart(e.target.checked)}
                        className="rounded border-slate-300 text-[#10847E] focus:ring-[#10847E]"
                      />
                      <span>Replace existing POS cart ({cart.length} item{cart.length > 1 ? 's' : ''})</span>
                    </label>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={handleAddApprovedToCart}
                    className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 shadow-md shadow-emerald-900/20"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Transfer Available Items to POS Cart</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : !scanError ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 shadow-sm text-center flex flex-col items-center justify-center space-y-3 min-h-[380px]">
              <div className="w-16 h-16 rounded-2xl bg-teal-50 text-[#10847E] flex items-center justify-center">
                <ScanLine className="w-8 h-8" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Real OCR Ready</h3>
              <p className="text-xs text-slate-500 max-w-xs">
                Upload any prescription image on the left and click <strong>Extract Text &amp; Scan Prescription</strong>. The scanner extracts actual text directly from your image.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
