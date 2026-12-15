import React, { useState } from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import { Medicine } from '../types';
import {
  Package,
  Plus,
  Search,
  Barcode,
  Edit2,
  Trash2,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Filter,
  MapPin,
  FileText,
  X,
  IndianRupee,
  AlertCircle,
  ChevronDown
} from 'lucide-react';

interface MedicineInventoryProps {
  setActiveTab: (tab: string) => void;
  onSelectMedicineForBatches?: (medicineId: string) => void;
}

export const MedicineInventory: React.FC<MedicineInventoryProps> = ({
  setActiveTab,
  onSelectMedicineForBatches
}) => {
  const { medicines, isAdmin, addMedicine, updateMedicine, deleteMedicine, formatCurrency, showToast } = usePharmacy();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [genericName, setGenericName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('Antibiotics');
  const [dosageForm, setDosageForm] = useState('Tablet');
  const [strength, setStrength] = useState('500mg');
  const [price, setPrice] = useState(85.0);
  const [reorderLevel, setReorderLevel] = useState(25);
  const [manufacturer, setManufacturer] = useState('');
  const [locationRack, setLocationRack] = useState('Rack A-01');
  const [prescriptionRequired, setPrescriptionRequired] = useState(true);
  const [description, setDescription] = useState('');

  const categories = [
    'All',
    'Antibiotics',
    'Analgesics',
    'Cardiology',
    'Antidiabetic',
    'Respiratory',
    'GI & Digestion',
    'Vitamins'
  ];

  const filteredMedicines = medicines.filter(m => {
    const matchCat = selectedCategory === 'All' || m.category === selectedCategory;
    const matchSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.genericName.toLowerCase().includes(search.toLowerCase()) ||
      m.barcode.includes(search);
    return matchCat && matchSearch;
  });

  const handleOpenAddModal = () => {
    setEditingMedicine(null);
    setName('');
    setGenericName('');
    setBarcode(`8901088${Math.floor(100000 + Math.random() * 900000)}`);
    setCategory('Antibiotics');
    setDosageForm('Tablet');
    setStrength('500mg');
    setPrice(95.00);
    setReorderLevel(25);
    setManufacturer('');
    setLocationRack('Rack A-05');
    setPrescriptionRequired(true);
    setDescription('');
    setShowModal(true);
  };

  const handleOpenEditModal = (med: Medicine) => {
    setEditingMedicine(med);
    setName(med.name);
    setGenericName(med.genericName);
    setBarcode(med.barcode);
    setCategory(med.category);
    setDosageForm(med.dosageForm);
    setStrength(med.strength);
    setPrice(med.price);
    setReorderLevel(med.reorderLevel);
    setManufacturer(med.manufacturer);
    setLocationRack(med.locationRack);
    setPrescriptionRequired(med.prescriptionRequired);
    setDescription(med.description || '');
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !barcode.trim()) {
      showToast('Brand Name and Barcode are mandatory.', 'warning');
      return;
    }

    if (editingMedicine) {
      updateMedicine(editingMedicine.id, {
        name,
        genericName,
        barcode,
        category,
        dosageForm,
        strength,
        price: Number(price),
        reorderLevel: Number(reorderLevel),
        manufacturer,
        locationRack,
        prescriptionRequired,
        description
      });
    } else {
      addMedicine({
        name,
        genericName,
        barcode,
        category,
        dosageForm,
        strength,
        price: Number(price),
        reorderLevel: Number(reorderLevel),
        manufacturer: manufacturer || 'Indian Pharma Labs',
        locationRack: locationRack || 'Rack Gen-1',
        prescriptionRequired,
        description
      });
    }

    setShowModal(false);
  };

  const handleDelete = (id: string, medName: string) => {
    if (window.confirm(`Are you sure you want to remove "${medName}" and its batch records?`)) {
      deleteMedicine(id);
    }
  };

  return (
    <div className="page-enter">
      {/* ── Page Header (Sticky) ─────────────────────────────── */}
      <div className="bg-white border-b border-[#E6EBF4] px-6 py-4 sticky top-0 z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-[#30363C]">Medicine Catalog</h1>
            <span className="badge-teal text-xs">
              {medicines.length} Formulations
            </span>
          </div>
          <p className="text-xs text-[#8897A2] mt-0.5">
            Formulations, MRP retail prices, barcodes, reorder thresholds, and shelf locations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Inline search input */}
          <div className="relative w-64 md:w-72">
            <Search className="w-4 h-4 text-[#8897A2] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search name, generic, barcode..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pe-input pl-9 pr-8 text-xs h-9"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8897A2] hover:text-[#30363C]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {isAdmin && (
            <button
              onClick={handleOpenAddModal}
              className="btn-primary text-xs shrink-0 h-9"
            >
              <Plus className="w-4 h-4" />
              <span>Add Medicine</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Content ─────────────────────────────────────────── */}
      <div className="p-6 space-y-6">
        {/* Category filter: horizontal scrollable pill row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {categories.map(cat => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors border ${
                  isActive
                    ? 'bg-[#E8F7F3] text-[#10847E] border-[#10847E]/30 font-bold'
                    : 'bg-[#F5F8FC] text-[#4F585E] border-[#E6EBF4] hover:bg-[#EDF2F9]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Data table */}
        <div className="pe-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="pe-table w-full">
              <thead>
                <tr>
                  <th>Medicine Name / Generic</th>
                  <th>Form / Strength</th>
                  <th>Category</th>
                  <th className="text-right">MRP</th>
                  <th>Stock</th>
                  <th>Rack</th>
                  <th>Rx?</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMedicines.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-[#8897A2]">
                      <Package className="w-8 h-8 mx-auto mb-2 text-[#8897A2]/50" />
                      <p className="text-sm font-medium text-[#4F585E]">No formulations found</p>
                      <p className="text-xs mt-1 text-[#8897A2]">Try adjusting your search criteria or category filter</p>
                    </td>
                  </tr>
                ) : (
                  filteredMedicines.map(med => {
                    const isOutOfStock = med.totalStock === 0;
                    const isLowStock = !isOutOfStock && med.totalStock <= med.reorderLevel;

                    return (
                      <tr key={med.id}>
                        {/* Medicine Name / Generic */}
                        <td>
                          <div>
                            <div className="font-semibold text-[#30363C] text-sm flex items-center gap-1.5">
                              <span>{med.name}</span>
                              {med.prescriptionRequired && (
                                <span className="badge-info text-[9px] px-1.5 py-0 font-bold" title="Prescription Required">
                                  Rx
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#8897A2]">{med.genericName}</div>
                            <div className="text-[11px] text-[#8897A2] flex items-center gap-1 mt-0.5 font-mono">
                              <Barcode className="w-3 h-3 text-[#8897A2]" />
                              <span>{med.barcode}</span>
                              {med.manufacturer && <span className="text-[#8897A2]"> • {med.manufacturer}</span>}
                            </div>
                          </div>
                        </td>

                        {/* Form / Strength */}
                        <td>
                          <span className="text-xs font-medium text-[#4F585E]">
                            {med.dosageForm} ({med.strength})
                          </span>
                        </td>

                        {/* Category */}
                        <td>
                          <span className="badge-muted text-xs">
                            {med.category}
                          </span>
                        </td>

                        {/* MRP */}
                        <td className="text-right">
                          <span className="font-bold text-[#30363C] text-xs">
                            {formatCurrency(med.price)}
                          </span>
                        </td>

                        {/* Stock */}
                        <td>
                          <div className="text-xs">
                            <span className="font-semibold text-[#30363C]">{med.totalStock} units</span>
                            <span className="text-[11px] text-[#8897A2] block">Min: {med.reorderLevel}</span>
                          </div>
                        </td>

                        {/* Rack */}
                        <td>
                          <div className="flex items-center gap-1 text-xs text-[#4F585E]">
                            <MapPin className="w-3 h-3 text-[#8897A2]" />
                            <span>{med.locationRack}</span>
                          </div>
                        </td>

                        {/* Rx? */}
                        <td>
                          {med.prescriptionRequired ? (
                            <span className="badge-info text-xs font-semibold">Rx Req</span>
                          ) : (
                            <span className="badge-muted text-xs">OTC</span>
                          )}
                        </td>

                        {/* Status */}
                        <td>
                          {isOutOfStock ? (
                            <span className="badge-error text-xs">
                              <AlertCircle className="w-3 h-3" />
                              <span>Out of Stock</span>
                            </span>
                          ) : isLowStock ? (
                            <span className="badge-warning text-xs">
                              <AlertTriangle className="w-3 h-3" />
                              <span>Low Stock</span>
                            </span>
                          ) : (
                            <span className="badge-success text-xs">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>In Stock</span>
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => {
                                if (onSelectMedicineForBatches) onSelectMedicineForBatches(med.id);
                                setActiveTab('batches');
                              }}
                              title="View Batches"
                              className="btn-ghost p-1.5 text-xs text-[#10847E] hover:text-[#0e746e] hover:bg-[#E8F7F3] rounded"
                            >
                              <Layers className="w-3.5 h-3.5" />
                            </button>
                            {isAdmin && (
                              <>
                                <button
                                  onClick={() => handleOpenEditModal(med)}
                                  title="Edit Medicine"
                                  className="btn-ghost p-1.5 text-xs text-[#4F585E] hover:text-[#30363C] rounded"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDelete(med.id, med.name)}
                                  title="Delete Formulation"
                                  className="btn-danger p-1.5 text-xs rounded !px-1.5 !py-1.5"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Add / Edit Medicine Modal ───────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="pe-card max-w-xl w-full p-6 shadow-2xl relative my-8 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-[#EDF2F9]">
              <div>
                <h3 className="text-base font-bold text-[#30363C]">
                  {editingMedicine ? 'Edit Formulation Details' : 'Add New Medicine Formulation'}
                </h3>
                <p className="text-xs text-[#8897A2] mt-0.5">
                  {editingMedicine
                    ? 'Update formulation metadata and inventory settings'
                    : 'Enter medicine specifications for inventory catalog'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 text-[#8897A2] hover:text-[#30363C] hover:bg-[#F5F8FC] rounded-md transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="pe-label">Brand Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Dolo 650"
                    className="pe-input"
                  />
                </div>

                <div>
                  <label className="pe-label">Generic / Salt Name *</label>
                  <input
                    type="text"
                    required
                    value={genericName}
                    onChange={e => setGenericName(e.target.value)}
                    placeholder="e.g. Paracetamol"
                    className="pe-input"
                  />
                </div>

                <div>
                  <label className="pe-label">Barcode *</label>
                  <input
                    type="text"
                    required
                    value={barcode}
                    onChange={e => setBarcode(e.target.value)}
                    placeholder="8901234567890"
                    className="pe-input font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="pe-label">Therapeutic Class</label>
                  <div className="relative">
                    <select
                      value={category}
                      onChange={e => setCategory(e.target.value)}
                      className="pe-select pr-8"
                    >
                      {categories.filter(c => c !== 'All').map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#8897A2] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="pe-label">Dosage Form</label>
                  <div className="relative">
                    <select
                      value={dosageForm}
                      onChange={e => setDosageForm(e.target.value)}
                      className="pe-select pr-8"
                    >
                      <option value="Tablet">Tablet</option>
                      <option value="Capsule">Capsule</option>
                      <option value="Syrup">Syrup</option>
                      <option value="Injection">Injection</option>
                      <option value="Inhaler">Inhaler</option>
                      <option value="Ointment">Ointment</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#8897A2] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="pe-label">Strength</label>
                  <input
                    type="text"
                    value={strength}
                    onChange={e => setStrength(e.target.value)}
                    placeholder="e.g. 500mg, 100ml"
                    className="pe-input"
                  />
                </div>

                <div>
                  <label className="pe-label">Retail MRP (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={price}
                    onChange={e => setPrice(Number(e.target.value))}
                    className="pe-input font-semibold text-[#10847E]"
                  />
                </div>

                <div>
                  <label className="pe-label">Reorder Safety Level *</label>
                  <input
                    type="number"
                    required
                    value={reorderLevel}
                    onChange={e => setReorderLevel(Number(e.target.value))}
                    className="pe-input"
                  />
                </div>

                <div>
                  <label className="pe-label">Manufacturer</label>
                  <input
                    type="text"
                    value={manufacturer}
                    onChange={e => setManufacturer(e.target.value)}
                    placeholder="e.g. Cipla / Sun Pharma"
                    className="pe-input"
                  />
                </div>

                <div>
                  <label className="pe-label">Shelf Rack Location</label>
                  <input
                    type="text"
                    value={locationRack}
                    onChange={e => setLocationRack(e.target.value)}
                    placeholder="e.g. Rack A-02"
                    className="pe-input"
                  />
                </div>
              </div>

              <div>
                <label className="pe-label">Description (Optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Clinical notes or packaging details..."
                  className="pe-input"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="rxReqModal"
                  checked={prescriptionRequired}
                  onChange={e => setPrescriptionRequired(e.target.checked)}
                  className="w-4 h-4 rounded text-[#10847E] focus:ring-[#10847E] border-[#E6EBF4]"
                />
                <label htmlFor="rxReqModal" className="text-xs font-semibold text-[#30363C] cursor-pointer">
                  Prescription Required (Schedule H / Rx Medicine)
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EDF2F9]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-ghost text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary text-xs"
                >
                  {editingMedicine ? 'Save Changes' : 'Create Formulation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
