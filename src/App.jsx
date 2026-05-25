import React, { useState, useEffect } from 'react';
import {
  IconDashboard, IconFileText, IconClipboardCheck, IconBanknote,
  IconAlertCircle, IconCheckCircle2, IconXCircle, IconClock,
  IconPlusCircle, IconEdit, IconDownload
} from './components/Icons';
import CustomComboBox from './components/CustomComboBox';
import TableTemplate from './components/TableTemplate';
import { KECAMATAN_PIC, KECAMATAN_LIST, PIC_LIST, SEKOLAH_DATA, RINCIAN_OPTIONS, INITIAL_DATA } from './data/constants';
import { formatRupiah, downloadExcel, downloadExcelKendala } from './utils/helpers';
import { getRakData } from './data/rakConstants';
import {
  getConfiguredUrl,
  saveConfiguredUrl,
  clearConfiguredUrl,
  fetchAllData,
  addSpj,
  updateStatus,
  editSpj,
  deleteSpj,
  reorderSpj
} from './services/sheetsApi';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dataSpj, setDataSpj] = useState(INITIAL_DATA);
  const [addForm, setAddForm] = useState({ kecamatan: '', sekolah: '', rincian: '', nominal: '', triwulan: 'Triwulan 1' });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSpj, setSelectedSpj] = useState(null);
  const [verdict, setVerdict] = useState('Siap Cair');
  const [notes, setNotes] = useState('');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingSpj, setEditingSpj] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [aksesPic, setAksesPic] = useState('Semua');

  // Google Sheets database integration state
  const [hasUrl, setHasUrl] = useState(!!getConfiguredUrl());
  const [sheetUrl, setSheetUrl] = useState(getConfiguredUrl());
  const [isLoading, setIsLoading] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [showConfigModal, setShowConfigModal] = useState(false);

  // RAK BOS 2026 States
  const [rakData, setRakData] = useState(() => getRakData());
  const [searchRak, setSearchRak] = useState('');
  const [filterKecamatan, setFilterKecamatan] = useState('Semua');
  const [filterTriwulan, setFilterTriwulan] = useState('Semua');
  const [selectedSchoolForDetail, setSelectedSchoolForDetail] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isTabelSembunyi, setIsTabelSembunyi] = useState(false);
  const [modalTriwulanFilter, setModalTriwulanFilter] = useState('Semua');
  const [rakPage, setRakPage] = useState(1);

  const handleSearchRakChange = (e) => { setSearchRak(e.target.value); setRakPage(1); };
  const handleFilterKecamatanChange = (e) => { setFilterKecamatan(e.target.value); setRakPage(1); };
  const handleFilterTriwulanChange = (e) => { setFilterTriwulan(e.target.value); setRakPage(1); };

  // Load data from Google Sheets (if URL configured)
  const loadDataFromSheets = async () => {
    if (!getConfiguredUrl()) {
      setDataSpj(INITIAL_DATA);
      setHasUrl(false);
      return;
    }
    setIsLoading(true);
    setSyncError('');
    try {
      const response = await fetchAllData();
      setDataSpj(response.data || []);
      setHasUrl(true);
    } catch (err) {
      console.error(err);
      if (err.message === 'NOT_CONFIGURED') {
        setSyncError('URL Google Sheets belum diatur.');
        setHasUrl(false);
      } else {
        setSyncError(err.message || 'Gagal memuat data dari Google Sheets. Periksa koneksi internet atau validitas URL Apps Script.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDataFromSheets();
  }, []);

  const stats = {
    total: dataSpj.length,
    menunggu: dataSpj.filter(d => d.status === 'Menunggu Verifikasi').length,
    siapCair: dataSpj.filter(d => d.status === 'Siap Cair').length,
    revisi: dataSpj.filter(d => d.status === 'Revisi').length,
    ditunda: dataSpj.filter(d => d.status === 'Ditunda').length,
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    let newForm = { ...addForm, [name]: value };
    if (name === 'kecamatan') newForm.sekolah = '';
    setAddForm(newForm);
  };

  const handleAddNewSpj = async (e) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];
    const newSpjData = {
      kecamatan: addForm.kecamatan,
      pic: KECAMATAN_PIC[addForm.kecamatan],
      sekolah: addForm.sekolah,
      tanggal: today,
      triwulan: addForm.triwulan,
      rincian: addForm.rincian,
      nominal: Number(addForm.nominal)
    };

    if (hasUrl) {
      setIsLoading(true);
      try {
        const res = await addSpj(newSpjData);
        setDataSpj([res.data, ...dataSpj]);
        setAddForm({ kecamatan: '', sekolah: '', rincian: '', nominal: '', triwulan: 'Triwulan 1' });
        alert('SPJ Baru berhasil disimpan ke Google Sheets!');
        setActiveTab('verifikasi');
      } catch (err) {
        alert('Gagal menyimpan ke Google Sheets: ' + err.message);
      } finally {
        setIsLoading(false);
      }
    } else {
      const newSpj = {
        id: `SPJ-00${dataSpj.length + 1}`,
        ...newSpjData,
        status: 'Menunggu Verifikasi',
        catatan: ''
      };
      setDataSpj([newSpj, ...dataSpj]);
      setAddForm({ kecamatan: '', sekolah: '', rincian: '', nominal: '', triwulan: 'Triwulan 1' });
      alert('Mode Demo Lokal: SPJ Baru berhasil ditambahkan ke antrian!');
      setActiveTab('verifikasi');
    }
  };

  const openVerifyModal = (spj) => { setSelectedSpj(spj); setVerdict('Siap Cair'); setNotes(''); setIsModalOpen(true); };

  const submitVerification = async () => {
    const today = new Date().toISOString().split('T')[0];
    const finalNotes = verdict === 'Siap Cair' ? '' : notes;
    
    if (hasUrl) {
      setIsLoading(true);
      try {
        await updateStatus(selectedSpj.id, verdict, finalNotes);
        setDataSpj(dataSpj.map(spj =>
          spj.id === selectedSpj.id
            ? { ...spj, status: verdict, catatan: finalNotes, tanggal: today }
            : spj
        ));
        setIsModalOpen(false);
      } catch (err) {
        alert('Gagal memperbarui status di Google Sheets: ' + err.message);
      } finally {
        setIsLoading(false);
      }
    } else {
      setDataSpj(dataSpj.map(spj =>
        spj.id === selectedSpj.id
          ? { ...spj, status: verdict, catatan: finalNotes, tanggal: today }
          : spj
      ));
      setIsModalOpen(false);
    }
  };

  const handleDeleteSpj = async (id) => {
    if (!window.confirm('Hapus data SPJ ini secara permanen?')) return;
    
    if (hasUrl) {
      setIsLoading(true);
      try {
        await deleteSpj(id);
        setDataSpj(dataSpj.filter(spj => spj.id !== id));
        alert('SPJ berhasil dihapus dari Google Sheets!');
      } catch (err) {
        alert('Gagal menghapus data dari Google Sheets: ' + err.message);
      } finally {
        setIsLoading(false);
      }
    } else {
      setDataSpj(dataSpj.filter(spj => spj.id !== id));
    }
  };

  const handleOpenEdit = (spj) => { setEditingSpj(spj); setIsEditModalOpen(true); };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const selectedKecamatan = formData.get('kecamatan');
    const updatedFields = {
      kecamatan: selectedKecamatan,
      pic: KECAMATAN_PIC[selectedKecamatan],
      sekolah: formData.get('sekolah'),
      triwulan: formData.get('triwulan'),
      nominal: Number(formData.get('nominal')),
      rincian: formData.get('rincian'),
    };

    if (hasUrl) {
      setIsLoading(true);
      try {
        await editSpj(editingSpj.id, updatedFields);
        setDataSpj(dataSpj.map(spj =>
          spj.id === editingSpj.id
            ? { ...spj, ...updatedFields }
            : spj
        ));
        setIsEditModalOpen(false);
        setEditingSpj(null);
        alert('Perubahan berhasil disimpan ke Google Sheets!');
      } catch (err) {
        alert('Gagal menyimpan perubahan ke Google Sheets: ' + err.message);
      } finally {
        setIsLoading(false);
      }
    } else {
      setDataSpj(dataSpj.map(spj =>
        spj.id === editingSpj.id
          ? { ...spj, ...updatedFields }
          : spj
      ));
      setIsEditModalOpen(false);
      setEditingSpj(null);
    }
  };

  const handleDragStart = (e, id) => { setDraggedId(id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); };
  const handleDragOver = (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; };
  const handleDrop = async (e, targetId) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return setDraggedId(null);
    const draggedIdx = dataSpj.findIndex(item => item.id === draggedId);
    const targetIdx = dataSpj.findIndex(item => item.id === targetId);
    if (draggedIdx !== -1 && targetIdx !== -1) {
      const newData = [...dataSpj];
      const [removed] = newData.splice(draggedIdx, 1);
      newData.splice(targetIdx, 0, removed);
      
      // Update local state immediately for responsive UI
      setDataSpj(newData);
      
      if (hasUrl) {
        try {
          const orderedIds = newData.map(item => item.id);
          await reorderSpj(orderedIds);
        } catch (err) {
          alert('Gagal menyimpan urutan baru ke Google Sheets: ' + err.message);
          loadDataFromSheets();
        }
      }
    }
    setDraggedId(null);
  };
  const handleDragEnd = () => setDraggedId(null);

  // ---- RENDER DASHBOARD ----
  const renderDashboard = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Ringkasan Alur SPJ</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-lg"><IconFileText size={24} /></div>
          <div><p className="text-sm text-gray-500">Total SPJ Masuk</p><p className="text-2xl font-bold">{stats.total}</p></div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center space-x-4 cursor-pointer hover:bg-gray-50" onClick={() => setActiveTab('verifikasi')}>
          <div className="p-3 bg-yellow-100 text-yellow-600 rounded-lg"><IconClock size={24} /></div>
          <div><p className="text-sm text-gray-500">Menunggu Verifikasi</p><p className="text-2xl font-bold">{stats.menunggu}</p></div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center space-x-4 cursor-pointer hover:bg-gray-50" onClick={() => setActiveTab('siapCair')}>
          <div className="p-3 bg-green-100 text-green-600 rounded-lg"><IconCheckCircle2 size={24} /></div>
          <div><p className="text-sm text-gray-500">Antrian Siap Cair</p><p className="text-2xl font-bold">{stats.siapCair}</p></div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center space-x-4 cursor-pointer hover:bg-gray-50" onClick={() => setActiveTab('kendala')}>
          <div className="p-3 bg-red-100 text-red-600 rounded-lg"><IconAlertCircle size={24} /></div>
          <div><p className="text-sm text-gray-500">Revisi / Ditunda</p><p className="text-2xl font-bold">{stats.revisi + stats.ditunda}</p></div>
        </div>
      </div>
    </div>
  );

  // ---- RENDER FORM PENERIMAAN ----
  const renderPenerimaan = () => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
        <IconPlusCircle className="mr-2 text-blue-600" size={24} /> Form Penerimaan SPJ Baru
      </h2>
      <form onSubmit={handleAddNewSpj} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-gray-700">Kecamatan</label>
              {addForm.kecamatan && (
                <span className="text-xs font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                  PIC: {KECAMATAN_PIC[addForm.kecamatan]}
                </span>
              )}
            </div>
            <select required name="kecamatan" value={addForm.kecamatan} onChange={handleFormChange} className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
              <option value="">-- Pilih Kecamatan --</option>
              {KECAMATAN_LIST.map(kec => <option key={kec} value={kec}>{kec}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Sekolah</label>
            <select required name="sekolah" value={addForm.sekolah} onChange={handleFormChange} disabled={!addForm.kecamatan} className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100">
              <option value="">-- Pilih Sekolah --</option>
              {addForm.kecamatan && SEKOLAH_DATA[addForm.kecamatan]?.map(sek => <option key={sek} value={sek}>{sek}</option>)}
            </select>
          </div>
        </div>

        <div className="relative z-20">
          <label className="block text-sm font-medium text-gray-700 mb-1">Rincian Belanja Singkat</label>
          <CustomComboBox
            name="rincian"
            value={addForm.rincian}
            onChange={handleFormChange}
            options={RINCIAN_OPTIONS}
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Pilih rekening atau ketik bebas..."
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4 relative z-10">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nominal (Rp)</label>
            <input required name="nominal" value={addForm.nominal} onChange={handleFormChange} type="number" min="0" className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="10000000" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Triwulan Pelaksanaan</label>
            <select required name="triwulan" value={addForm.triwulan} onChange={handleFormChange} className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium">
              <option value="Triwulan 1">Triwulan 1 (Jan-Mar)</option>
              <option value="Triwulan 2">Triwulan 2 (Apr-Jun)</option>
              <option value="Triwulan 3">Triwulan 3 (Jul-Sep)</option>
              <option value="Triwulan 4">Triwulan 4 (Okt-Des)</option>
            </select>
          </div>
        </div>

        <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg mt-4 shadow-md transition">
          Simpan &amp; Antrekan Verifikasi
        </button>
      </form>
    </div>
  );

  // ---- RENDER TAB CONTENT ----
  const renderTabContent = () => {
    let dataSpjFiltered = dataSpj.filter(spj =>
      activeTab === 'verifikasi' ? spj.status === 'Menunggu Verifikasi'
      : activeTab === 'siapCair' ? spj.status === 'Siap Cair'
      : spj.status === 'Revisi' || spj.status === 'Ditunda'
    );
    if (activeTab === 'verifikasi' && aksesPic !== 'Semua') {
      dataSpjFiltered = dataSpjFiltered.filter(spj => spj.pic === aksesPic);
    }

    return (
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">
            {activeTab === 'verifikasi' ? 'Antrian Verifikasi SPJ'
              : activeTab === 'siapCair' ? 'Daftar SPJ Siap Cair'
              : 'Daftar SPJ Revisi & Ditunda'}
          </h2>
          {activeTab === 'siapCair' && (
            <button onClick={() => downloadExcel(dataSpjFiltered)} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center shadow-md transition">
              <IconDownload size={16} className="mr-2" /> Unduh Rekap (Excel)
            </button>
          )}
          {activeTab === 'kendala' && (
            <button onClick={() => downloadExcelKendala(dataSpjFiltered)} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center shadow-md transition">
              <IconDownload size={16} className="mr-2" /> Unduh Rekap (Excel)
            </button>
          )}
        </div>

        {activeTab === 'verifikasi' && (
          <div className="mb-6 bg-blue-50 border border-blue-200 p-4 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
            <div>
              <h3 className="font-bold text-blue-800 flex items-center"><IconClipboardCheck size={18} className="mr-2" />Mode Akses Verifikator</h3>
              <p className="text-sm text-blue-600 mt-1">Pilih nama PIC Anda untuk memfilter SPJ dan membuka akses Koreksi/Edit/Hapus.</p>
            </div>
            <select
              value={aksesPic}
              onChange={(e) => setAksesPic(e.target.value)}
              className="w-full md:w-auto p-2.5 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-bold bg-white text-gray-700 cursor-pointer shadow-sm"
            >
              <option value="Semua">-- Semua PIC (Hanya Mode Lihat) --</option>
              {PIC_LIST.map(pic => <option key={pic} value={pic}>Login sbg PIC: {pic}</option>)}
            </select>
          </div>
        )}

        <TableTemplate
          data={dataSpjFiltered}
          showVerifyAction={activeTab === 'verifikasi' || activeTab === 'kendala'}
          isDraggable={activeTab === 'siapCair'}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          draggedId={draggedId}
          requiresPicLock={activeTab === 'verifikasi'}
          currentPic={aksesPic}
          onVerify={openVerifyModal}
          onEdit={handleOpenEdit}
          onDelete={handleDeleteSpj}
        />
      </div>
    );
  };

  // ---- RENDER HALAMAN RAK BOS 2026 ----
  const renderRakPage = () => {
    const filteredRakData = rakData.filter(item => {
      const matchesSearch = item.sekolah.toLowerCase().includes(searchRak.toLowerCase()) || 
                            item.kecamatan.toLowerCase().includes(searchRak.toLowerCase());
      const matchesKecamatan = filterKecamatan === 'Semua' || item.kecamatan === filterKecamatan;
      return matchesSearch && matchesKecamatan;
    });

    let totalPagu = 0;
    let totalDiajukan = 0;

    const rakListWithStats = filteredRakData.map(school => {
      const schoolSpjs = dataSpj.filter(s => s.sekolah === school.sekolah && (s.status === 'Siap Cair' || s.status === 'Menunggu Verifikasi'));
      
      let schoolPagu = school.paguTotal;
      let schoolSpjFiltered = schoolSpjs;
      
      if (filterTriwulan !== 'Semua') {
        schoolPagu = school.budgetLines.reduce((acc, line) => {
          if (filterTriwulan === 'Triwulan 1') return acc + line.paguTw1;
          if (filterTriwulan === 'Triwulan 2') return acc + line.paguTw2;
          if (filterTriwulan === 'Triwulan 3') return acc + line.paguTw3;
          if (filterTriwulan === 'Triwulan 4') return acc + line.paguTw4;
          return acc;
        }, 0);
        
        schoolSpjFiltered = schoolSpjs.filter(s => s.triwulan === filterTriwulan);
      }
      
      const diajukan = schoolSpjFiltered.reduce((acc, s) => acc + s.nominal, 0);
      const sisa = schoolPagu - diajukan;
      const serapan = schoolPagu > 0 ? (diajukan / schoolPagu) * 100 : 0;
      
      totalPagu += schoolPagu;
      totalDiajukan += diajukan;
      
      return {
        ...school,
        activePagu: schoolPagu,
        activeDiajukan: diajukan,
        activeSisa: sisa,
        activeSerapan: serapan
      };
    });

    const totalSisa = totalPagu - totalDiajukan;
    const totalSerapanPersen = totalPagu > 0 ? (totalDiajukan / totalPagu) * 100 : 0;
    const totalSisaPersen = totalPagu > 0 ? (totalSisa / totalPagu) * 100 : 0;

    // Pagination
    const itemsPerPage = 15;
    const totalRakPages = Math.ceil(rakListWithStats.length / itemsPerPage);
    const paginatedRakList = rakListWithStats.slice((rakPage - 1) * itemsPerPage, rakPage * itemsPerPage);

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 flex items-center">
              <svg className="h-7 w-7 mr-2 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              RAK BOS 2026
            </h2>
            <p className="text-sm text-gray-500 mt-1">Rencana Anggaran Kegiatan — {rakListWithStats.length} dari {rakData.length} sekolah</p>
          </div>
        </div>

        {/* 3 PREMIUM CARDS SUMMARY */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">TOTAL PAGU DITAMPILKAN</p>
            <h3 className="text-2xl font-extrabold text-gray-800 mt-2">{formatRupiah(totalPagu)}</h3>
            <p className="text-xs text-gray-500 mt-2 font-medium">{rakListWithStats.length} sekolah</p>
          </div>
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition bg-gradient-to-br from-amber-50/50 to-white">
            <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">SUDAH DIAJUKAN (SPJ)</p>
            <h3 className="text-2xl font-extrabold text-amber-700 mt-2">{formatRupiah(totalDiajukan)}</h3>
            <p className="text-xs text-amber-600 mt-2 font-semibold">{totalSerapanPersen.toFixed(1)}% dari total pagu</p>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition bg-gradient-to-br from-emerald-50/50 to-white">
            <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">SISA PAGU</p>
            <h3 className="text-2xl font-extrabold text-emerald-700 mt-2">{formatRupiah(totalSisa)}</h3>
            <p className="text-xs text-emerald-600 mt-2 font-semibold">{totalSisaPersen.toFixed(1)}% tersisa</p>
          </div>
        </div>

        {/* SEARCH & FILTERS BAR */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:max-w-md">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input 
              type="text" 
              placeholder="Cari nama sekolah atau kecamatan..."
              value={searchRak}
              onChange={handleSearchRakChange}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm outline-none transition"
            />
          </div>

          <div className="flex gap-3 w-full md:w-auto">
            <select 
              value={filterKecamatan} 
              onChange={handleFilterKecamatanChange}
              className="flex-1 md:flex-none p-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-emerald-500 transition cursor-pointer"
            >
              <option value="Semua">Semua Kecamatan</option>
              {KECAMATAN_LIST.map(kec => <option key={kec} value={kec}>{kec}</option>)}
            </select>

            <select 
              value={filterTriwulan} 
              onChange={handleFilterTriwulanChange}
              className="flex-1 md:flex-none p-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-emerald-500 transition cursor-pointer"
            >
              <option value="Semua">Semua Triwulan</option>
              <option value="Triwulan 1">Triwulan 1</option>
              <option value="Triwulan 2">Triwulan 2</option>
              <option value="Triwulan 3">Triwulan 3</option>
              <option value="Triwulan 4">Triwulan 4</option>
            </select>
          </div>
        </div>

        {/* RAK DATA TABLE */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-emerald-600 text-white font-bold text-sm tracking-wide">
                  <th className="py-4 px-6 text-center w-16">No</th>
                  <th className="py-4 px-4">Sekolah</th>
                  <th className="py-4 px-4 w-40">Kecamatan</th>
                  <th className="py-4 px-4 text-right w-44">Pagu Total</th>
                  <th className="py-4 px-4 text-right w-44">Diajukan</th>
                  <th className="py-4 px-4 text-right w-44">Sisa Pagu</th>
                  <th className="py-4 px-4 w-48">Serapan</th>
                  <th className="py-4 px-6 text-center w-28">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm font-medium text-gray-700">
                {paginatedRakList.length > 0 ? (
                  paginatedRakList.map((item, index) => {
                    const globalIndex = (rakPage - 1) * itemsPerPage + index + 1;
                    return (
                      <tr key={item.sekolah} className="hover:bg-emerald-50/20 transition">
                        <td className="py-4 px-6 text-center font-bold text-gray-400">{globalIndex}</td>
                        <td className="py-4 px-4 font-bold text-gray-800">{item.sekolah}</td>
                        <td className="py-4 px-4 text-gray-500">{item.kecamatan}</td>
                        <td className="py-4 px-4 text-right font-semibold">{formatRupiah(item.activePagu)}</td>
                        <td className="py-4 px-4 text-right text-amber-600 font-bold">
                          {item.activeDiajukan > 0 ? formatRupiah(item.activeDiajukan) : '—'}
                        </td>
                        <td className="py-4 px-4 text-right text-emerald-600 font-bold">{formatRupiah(item.activeSisa)}</td>
                        <td className="py-4 px-4">
                          <div className="flex items-center space-x-2">
                            <div className="w-full bg-gray-100 rounded-full h-2">
                              <div 
                                className="bg-emerald-500 h-2 rounded-full transition-all duration-500" 
                                style={{ width: `${Math.min(item.activeSerapan, 100)}%` }}
                              ></div>
                            </div>
                            <span className="text-xs text-gray-500 w-10 text-right font-bold">
                              {item.activeSerapan.toFixed(0)}%
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <button 
                            onClick={() => {
                              setSelectedSchoolForDetail(item);
                              setIsDetailModalOpen(true);
                              setIsTabelSembunyi(false);
                            }}
                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-3.5 py-1.5 rounded-xl font-bold transition text-xs shadow-sm hover:shadow"
                          >
                            👁️ Detail
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-gray-400 font-bold">
                      Tidak ada sekolah yang cocok dengan pencarian Anda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION PANEL */}
          {totalRakPages > 1 && (
            <div className="bg-gray-50 px-6 py-4 flex items-center justify-between border-t border-gray-100">
              <span className="text-xs font-bold text-gray-500">
                Menampilkan halaman {rakPage} dari {totalRakPages} ({rakListWithStats.length} sekolah)
              </span>
              <div className="flex space-x-1.5">
                <button 
                  disabled={rakPage === 1}
                  onClick={() => setRakPage(prev => Math.max(prev - 1, 1))}
                  className="px-3.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold hover:bg-gray-50 transition disabled:opacity-50"
                >
                  Sebelumnya
                </button>
                <button 
                  disabled={rakPage === totalRakPages}
                  onClick={() => setRakPage(prev => Math.min(prev + 1, totalRakPages))}
                  className="px-3.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold hover:bg-gray-50 transition disabled:opacity-50"
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ---- RENDER TAB CONTENT ----

  return (
    <div className="min-h-screen bg-gray-100 flex font-sans">
      {/* SIDEBAR */}
      <aside className="w-64 bg-white shadow-md flex-col hidden md:flex z-10">
        <div className="p-6 border-b">
          <h1 className="text-xl font-extrabold text-blue-700">Sistem SPJ<span className="text-gray-800">BOS</span></h1>
          <p className="text-xs text-gray-500">Dinas Pendidikan</p>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium ${activeTab === 'dashboard' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <IconDashboard /> <span>Dashboard</span>
          </button>
          <button onClick={() => setActiveTab('penerimaan')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium ${activeTab === 'penerimaan' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <IconFileText /> <span>Terima SPJ Baru</span>
          </button>
          <button onClick={() => setActiveTab('verifikasi')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium ${activeTab === 'verifikasi' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <IconClipboardCheck /> <span className="flex-1 text-left">Antrian Verifikasi</span>
            {stats.menunggu > 0 && <span className="bg-yellow-400 text-yellow-900 text-xs px-2 rounded-full">{stats.menunggu}</span>}
          </button>
          <button onClick={() => setActiveTab('siapCair')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium ${activeTab === 'siapCair' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <IconBanknote /> <span>Antrian Siap Cair</span>
          </button>
          <button onClick={() => setActiveTab('kendala')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium ${activeTab === 'kendala' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <IconAlertCircle /> <span>Revisi &amp; Tunda</span>
          </button>
          
          <button onClick={() => setActiveTab('rak')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium ${activeTab === 'rak' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="flex-1 text-left">RAK BOS 2026</span>
            <span className="bg-emerald-100 text-emerald-800 text-xs px-2 rounded-full font-bold">389</span>
          </button>
        </nav>
      </aside>

      {/* MAIN */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="bg-white shadow-sm px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4 border-b">
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-gray-800 text-lg tracking-tight">Panel Verifikator SPJ</span>
            {isLoading && (
              <span className="flex items-center text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full animate-pulse font-medium">
                <svg className="animate-spin -ml-1 mr-1.5 h-3.5 w-3.5 text-blue-600" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Sinkronisasi...
              </span>
            )}
          </div>
          
          <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
            {/* Status Koneksi */}
            {hasUrl ? (
              <div className="flex items-center space-x-2 bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 rounded-full text-xs font-semibold text-emerald-700 shadow-sm relative">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
                <span className="h-2 w-2 rounded-full bg-emerald-500 absolute"></span>
                <span>Terhubung ke Google Sheets</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2 bg-amber-50 border border-amber-200 px-3.5 py-1.5 rounded-full text-xs font-semibold text-amber-700 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                <span>Mode Demo (Lokal)</span>
              </div>
            )}
            
            {/* Tombol Aksi Koneksi */}
            <div className="flex items-center space-x-1">
              {hasUrl && (
                <button 
                  onClick={loadDataFromSheets}
                  disabled={isLoading}
                  title="Sinkronkan Ulang Data"
                  className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-blue-600 transition disabled:opacity-50"
                >
                  <svg className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89H18" />
                  </svg>
                </button>
              )}
              <button 
                onClick={() => setShowConfigModal(true)}
                className={`flex items-center space-x-1 px-3.5 py-2 rounded-xl text-sm font-semibold transition shadow-sm ${hasUrl ? 'bg-gray-100 text-gray-700 hover:bg-gray-200' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>{hasUrl ? 'Pengaturan' : 'Hubungkan Sheets'}</span>
              </button>
            </div>
          </div>
        </header>
        
        <div className="flex-1 overflow-auto p-4 md:p-8 relative z-0">
          {syncError && (
            <div className="mb-6 bg-red-50 border border-red-200 p-4 rounded-xl flex items-start space-x-3 text-sm text-red-800 shadow-sm">
              <IconAlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-bold text-red-900">Masalah Sinkronisasi Database</h4>
                <p className="mt-1">{syncError}</p>
                <button onClick={loadDataFromSheets} className="mt-2 text-xs font-bold text-red-700 hover:text-red-900 bg-red-100 px-3 py-1.5 rounded-lg transition">Coba Hubungkan Kembali</button>
              </div>
            </div>
          )}
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'penerimaan' && renderPenerimaan()}
          {activeTab === 'rak' && renderRakPage()}
          {(activeTab === 'verifikasi' || activeTab === 'siapCair' || activeTab === 'kendala') && renderTabContent()}
        </div>
      </main>

      {/* MODAL VERIFIKASI */}
      {isModalOpen && selectedSpj && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-xl flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Verifikasi Berkas</h3>
              <button onClick={() => setIsModalOpen(false)}><IconXCircle /></button>
            </div>
            <div className="overflow-y-auto flex-1 space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg text-sm grid grid-cols-2 gap-4 border border-gray-200">
                <div>
                  <p><b>Instansi:</b> {selectedSpj.sekolah} (Kec. {selectedSpj.kecamatan})</p>
                  <p><b>PIC:</b> <span className="font-bold text-indigo-700">{selectedSpj.pic}</span></p>
                  <p><b>Tgl Update:</b> {selectedSpj.tanggal}</p>
                </div>
                <div>
                  <p><b>Triwulan:</b> {selectedSpj.triwulan}</p>
                  <p><b>Nominal:</b> <span className="text-blue-600 font-bold text-lg">{formatRupiah(selectedSpj.nominal)}</span></p>
                  <p className="mt-1"><b>Rincian:</b> <span className="bg-white px-2 py-1 rounded border shadow-sm block mt-1">{selectedSpj.rincian}</span></p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold mb-2">Keputusan Verifikator:</label>
                <div className="flex space-x-2">
                  <button onClick={() => setVerdict('Siap Cair')} className={`flex-1 py-3 border rounded text-sm transition ${verdict === 'Siap Cair' ? 'bg-green-100 border-green-500 text-green-700 font-bold shadow-inner' : 'hover:bg-gray-50'}`}>Diterima (Siap Cair)</button>
                  <button onClick={() => setVerdict('Revisi')} className={`flex-1 py-3 border rounded text-sm transition ${verdict === 'Revisi' ? 'bg-red-100 border-red-500 text-red-700 font-bold shadow-inner' : 'hover:bg-gray-50'}`}>Kembalikan (Revisi)</button>
                  <button onClick={() => setVerdict('Ditunda')} className={`flex-1 py-3 border rounded text-sm transition ${verdict === 'Ditunda' ? 'bg-orange-100 border-orange-500 text-orange-700 font-bold shadow-inner' : 'hover:bg-gray-50'}`}>Tunda Proses</button>
                </div>
              </div>
              {(verdict === 'Revisi' || verdict === 'Ditunda') && (
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows="2" className="w-full p-2 border rounded-lg text-sm" placeholder="Tulis alasan revisi/tunda..." />
                </div>
              )}
            </div>
            <div className="flex justify-end space-x-2 pt-4 border-t">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded text-gray-600 font-medium">Batal</button>
              <button onClick={submitVerification} className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold shadow-md">Simpan Perubahan</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDIT */}
      {isEditModalOpen && editingSpj && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl flex flex-col max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold flex items-center"><IconEdit className="mr-2 text-amber-500" size={24} /> Edit Data SPJ</h3>
              <button onClick={() => setIsEditModalOpen(false)}><IconXCircle className="text-gray-400 hover:text-gray-600" /></button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kecamatan</label>
                  <select required name="kecamatan" defaultValue={editingSpj.kecamatan} className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500">
                    {KECAMATAN_LIST.map(kec => <option key={kec} value={kec}>{kec}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nama Sekolah</label>
                  <input required name="sekolah" type="text" defaultValue={editingSpj.sekolah} className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 relative z-10">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Triwulan Pelaksanaan</label>
                  <select required name="triwulan" defaultValue={editingSpj.triwulan} className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500">
                    <option value="Triwulan 1">Triwulan 1 (Jan-Mar)</option>
                    <option value="Triwulan 2">Triwulan 2 (Apr-Jun)</option>
                    <option value="Triwulan 3">Triwulan 3 (Jul-Sep)</option>
                    <option value="Triwulan 4">Triwulan 4 (Okt-Des)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nominal (Rp)</label>
                  <input required name="nominal" type="number" min="0" defaultValue={editingSpj.nominal} className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500" />
                </div>
              </div>
              <div className="relative z-20">
                <label className="block text-sm font-medium text-gray-700 mb-1">Rincian Belanja Singkat</label>
                <CustomComboBox
                  name="rincian"
                  defaultValue={editingSpj.rincian}
                  options={RINCIAN_OPTIONS}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                  placeholder="Pilih rekening atau ketik bebas..."
                  required
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t relative z-10">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 border rounded text-gray-600 hover:bg-gray-50">Batal</button>
                <button type="submit" className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded font-bold transition">Simpan Perubahan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CONFIGURASI GOOGLE SHEETS */}
      {showConfigModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl flex flex-col max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold flex items-center text-blue-700">
                <svg className="h-6 w-6 mr-2 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Konfigurasi Google Sheets
              </h3>
              <button onClick={() => setShowConfigModal(false)}>
                <IconXCircle className="text-gray-400 hover:text-gray-600" />
              </button>
            </div>
            
            <div className="space-y-4 text-sm text-gray-600">
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-blue-900">
                <p className="font-bold flex items-center mb-1">
                  <svg className="h-5 w-5 mr-1.5 text-blue-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Tersimpan di Google Drive Anda
                </p>
                <p className="text-xs text-blue-700 leading-relaxed">
                  Semua data SPJ akan disimpan di akun Google Spreadsheet Anda (<strong className="font-semibold">dickysaya87@gmail.com</strong>) dan disinkronkan secara real-time. Data akan terbagi otomatis menjadi beberapa sheet sesuai status verifikasinya.
                </p>
              </div>
              
              <div className="space-y-2.5">
                <p className="font-bold text-gray-800">Langkah Setup Manual Google Apps Script:</p>
                <ol className="list-decimal list-inside space-y-1.5 pl-1 text-xs leading-relaxed text-gray-700">
                  <li>Buat Google Sheet baru di Google Drive Anda.</li>
                  <li>Di menu atas, pilih <strong className="font-semibold">Ekstensi (Extensions)</strong> &gt; <strong className="font-semibold">Apps Script</strong>.</li>
                  <li>Hapus semua kode default di editor, salin dan paste seluruh baris kode dari berkas <strong className="font-semibold">google-apps-script/Code.gs</strong> yang ada di proyek ini.</li>
                  <li>Simpan proyek dengan menekan tombol save (ikon disket) atau <kbd className="bg-gray-100 border px-1 rounded text-[10px]">Ctrl + S</kbd>.</li>
                  <li>Klik tombol <strong className="font-semibold text-blue-700">Deploy</strong> di kanan atas &gt; pilih <strong className="font-semibold">New deployment</strong>.</li>
                  <li>Klik ikon gerigi di sebelah "Select type", pilih <strong className="font-semibold">Web app</strong>.</li>
                  <li>Konfigurasikan:
                    <ul className="list-disc list-inside pl-4 mt-0.5 space-y-0.5 text-[11px] text-gray-600">
                      <li>Description: <span className="italic text-gray-500">API SPJ BOS</span></li>
                      <li>Execute as: <strong className="font-semibold">Me (dickysaya87@gmail.com)</strong></li>
                      <li>Who has access: <strong className="font-semibold text-amber-700">Anyone</strong> (agar aplikasi React bisa mengakses)</li>
                    </ul>
                  </li>
                  <li>Klik <strong className="font-semibold">Deploy</strong>. Lakukan otorisasi dengan akun Google Anda jika diminta (Klik <span className="italic">Advanced</span> &gt; <span className="italic">Go to Untitled project (unsafe)</span> untuk menyetujui).</li>
                  <li>Salin <strong className="font-semibold text-emerald-700">Web app URL</strong> yang dihasilkan (berawalan <code className="bg-gray-50 p-0.5 border rounded">https://script.google.com/macros/s/.../exec</code>).</li>
                </ol>
              </div>

              <hr className="my-3" />

              <form onSubmit={(e) => {
                e.preventDefault();
                const url = e.target.elements.appScriptUrl.value.trim();
                if (!url) {
                  alert('URL tidak boleh kosong!');
                  return;
                }
                if (!url.startsWith('https://script.google.com/')) {
                  alert('URL tidak valid! Harus berawalan dari Google Script.');
                  return;
                }
                saveConfiguredUrl(url);
                setHasUrl(true);
                setShowConfigModal(false);
                alert('URL Google Sheets berhasil disimpan! Memulai sinkronisasi...');
                loadDataFromSheets();
              }} className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">URL Web App Google Apps Script</label>
                  <input 
                    required 
                    name="appScriptUrl" 
                    type="url" 
                    defaultValue={sheetUrl}
                    placeholder="https://script.google.com/macros/s/.../exec" 
                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-mono text-xs text-gray-800 placeholder-gray-400 bg-gray-50 focus:bg-white transition"
                  />
                </div>
                
                <div className="flex justify-between items-center pt-2">
                  {hasUrl ? (
                    <button 
                      type="button" 
                      onClick={() => {
                        if (window.confirm('Putuskan koneksi dari Google Sheets? Aplikasi akan kembali ke Mode Demo Lokal.')) {
                          clearConfiguredUrl();
                          setSheetUrl('');
                          setHasUrl(false);
                          setDataSpj(INITIAL_DATA);
                          setShowConfigModal(false);
                          alert('Koneksi Google Sheets berhasil diputuskan.');
                        }
                      }}
                      className="px-4 py-2 text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition"
                    >
                      Putuskan Koneksi
                    </button>
                  ) : (
                    <div></div>
                  )}
                  
                  <div className="flex space-x-2">
                    <button 
                      type="button" 
                      onClick={() => setShowConfigModal(false)}
                      className="px-4 py-2 border rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-50 transition"
                    >
                      Batal
                    </button>
                    <button 
                      type="submit" 
                      className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold shadow-md transition"
                    >
                      Simpan &amp; Hubungkan
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETAIL RAK SEKOLAH BULANAN */}
      {isDetailModalOpen && selectedSchoolForDetail && (() => {
        const school = selectedSchoolForDetail;
        const schoolSpjs = dataSpj.filter(s => s.sekolah === school.sekolah && (s.status === 'Siap Cair' || s.status === 'Menunggu Verifikasi'));
        
        let filteredBudgetLines = school.budgetLines;
        let activeSchoolSpjs = schoolSpjs;
        
        if (modalTriwulanFilter !== 'Semua') {
          activeSchoolSpjs = schoolSpjs.filter(s => s.triwulan === modalTriwulanFilter);
        }
        
        const sudahDiajukan = activeSchoolSpjs.reduce((acc, s) => acc + s.nominal, 0);
        
        const totalPaguSekolah = modalTriwulanFilter === 'Semua' 
          ? school.paguTotal 
          : school.budgetLines.reduce((acc, line) => {
              if (modalTriwulanFilter === 'Triwulan 1') return acc + line.paguTw1;
              if (modalTriwulanFilter === 'Triwulan 2') return acc + line.paguTw2;
              if (modalTriwulanFilter === 'Triwulan 3') return acc + line.paguTw3;
              if (modalTriwulanFilter === 'Triwulan 4') return acc + line.paguTw4;
              return acc;
            }, 0);
            
        const sisaPaguSekolah = totalPaguSekolah - sudahDiajukan;
        const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

        return (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-white rounded-2xl max-w-7xl w-full p-6 shadow-xl flex flex-col max-h-[90vh] overflow-hidden">
              
              {/* MODAL HEADER */}
              <div className="bg-emerald-600 -mx-6 -mt-6 px-6 py-4 flex justify-between items-center text-white">
                <div>
                  <h3 className="text-xl font-extrabold tracking-tight">{school.sekolah}</h3>
                  <p className="text-xs opacity-90 font-medium mt-0.5">Kecamatan: {school.kecamatan} • PIC: <span className="font-bold underline">{school.pic}</span></p>
                </div>
                <button 
                  onClick={() => setIsDetailModalOpen(false)}
                  className="p-1 hover:bg-emerald-700 rounded-full transition outline-none"
                >
                  <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* CARD RINGKASAN DI MODAL */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-5 flex-shrink-0">
                <div className="bg-gray-50 border border-gray-100 p-4 rounded-xl text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">TOTAL PAGU SETAHUN</p>
                  <h4 className="text-lg font-extrabold text-gray-800 mt-1">{formatRupiah(totalPaguSekolah)}</h4>
                </div>
                <div className="bg-amber-50/50 border border-amber-100 p-4 rounded-xl text-center">
                  <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">SUDAH DIAJUKAN</p>
                  <h4 className="text-lg font-extrabold text-amber-700 mt-1">{formatRupiah(sudahDiajukan)}</h4>
                </div>
                <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-xl text-center">
                  <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">SISA PAGU</p>
                  <h4 className="text-lg font-extrabold text-emerald-700 mt-1">{formatRupiah(sisaPaguSekolah)}</h4>
                </div>
              </div>

              {/* FILTER & TOGGLE BUTTONS */}
              <div className="flex justify-between items-center mb-4 flex-shrink-0">
                <div className="flex items-center space-x-2">
                  <select 
                    value={modalTriwulanFilter}
                    onChange={(e) => setModalTriwulanFilter(e.target.value)}
                    className="p-2 border border-gray-200 rounded-lg text-xs font-bold text-gray-700 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer bg-white"
                  >
                    <option value="Semua">Semua Triwulan</option>
                    <option value="Triwulan 1">Triwulan 1</option>
                    <option value="Triwulan 2">Triwulan 2</option>
                    <option value="Triwulan 3">Triwulan 3</option>
                    <option value="Triwulan 4">Triwulan 4</option>
                  </select>
                  <span className="text-xs font-bold text-gray-400">
                    {filteredBudgetLines.length} rekening belanja
                  </span>
                </div>

                <button 
                  onClick={() => setIsTabelSembunyi(!isTabelSembunyi)}
                  className="flex items-center space-x-1.5 px-3 py-2 border border-gray-200 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-50 transition shadow-sm"
                >
                  <span>{isTabelSembunyi ? '👁️ Tampilkan Tabel' : '👁️‍🗨️ Sembunyikan Tabel'}</span>
                </button>
              </div>

              {/* TABLE CONTAINER */}
              <div className="flex-1 overflow-y-auto min-h-0 border rounded-2xl border-gray-100">
                {!isTabelSembunyi ? (
                  <div className="overflow-x-auto h-full">
                    <table className="w-full text-left border-collapse min-w-[1200px]">
                      <thead className="sticky top-0 z-10">
                        <tr className="bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider text-center border-b">
                          <th className="py-3 px-4 text-left font-bold" rowSpan="2">Rekening Belanja</th>
                          <th className="py-2 px-2 border-b border-l border-emerald-500" colSpan="4">Alokasi Pagu Anggaran (Triwulan)</th>
                          <th className="py-2 px-2 border-b border-l border-emerald-500" colSpan="12">Realisasi SPJ Bulanan (Laporan)</th>
                          <th className="py-3 px-4 text-right font-bold w-36 border-l border-emerald-500" rowSpan="2">Sisa Pagu</th>
                        </tr>
                        <tr className="bg-emerald-700 text-white font-semibold text-[10px] text-center border-b border-emerald-800">
                          <th className="py-2 px-2 border-l border-emerald-600 w-20">TW 1</th>
                          <th className="py-2 px-2 border-l border-emerald-600 w-20">TW 2</th>
                          <th className="py-2 px-2 border-l border-emerald-600 w-20">TW 3</th>
                          <th className="py-2 px-2 border-l border-emerald-600 w-20">TW 4</th>
                          
                          {MONTH_NAMES.map(m => (
                            <th key={m} className="py-2 px-1 border-l border-emerald-600 w-14">{m}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-xs font-semibold text-gray-700">
                        {filteredBudgetLines.map((line) => {
                          const lineSpjs = activeSchoolSpjs.filter(s => s.rincian === line.rincian);
                          const totalLineDiajukan = lineSpjs.reduce((acc, s) => acc + s.nominal, 0);
                          
                          let activeLinePagu = line.paguTotal;
                          if (modalTriwulanFilter !== 'Semua') {
                            if (modalTriwulanFilter === 'Triwulan 1') activeLinePagu = line.paguTw1;
                            if (modalTriwulanFilter === 'Triwulan 2') activeLinePagu = line.paguTw2;
                            if (modalTriwulanFilter === 'Triwulan 3') activeLinePagu = line.paguTw3;
                            if (modalTriwulanFilter === 'Triwulan 4') activeLinePagu = line.paguTw4;
                          }
                          
                          const sisaLinePagu = activeLinePagu - totalLineDiajukan;

                          return (
                            <tr key={line.rincian} className="hover:bg-gray-50/50 transition">
                              <td className="py-3 px-4 font-bold text-gray-800 border-r text-wrap max-w-xs">{line.rincian}</td>
                              
                              {/* Budgets */}
                              <td className={`py-3 px-2 text-right border-r font-medium ${modalTriwulanFilter !== 'Semua' && modalTriwulanFilter !== 'Triwulan 1' ? 'text-gray-300' : ''}`}>
                                {formatRupiah(line.paguTw1)}
                              </td>
                              <td className={`py-3 px-2 text-right border-r font-medium ${modalTriwulanFilter !== 'Semua' && modalTriwulanFilter !== 'Triwulan 2' ? 'text-gray-300' : ''}`}>
                                {formatRupiah(line.paguTw2)}
                              </td>
                              <td className={`py-3 px-2 text-right border-r font-medium ${modalTriwulanFilter !== 'Semua' && modalTriwulanFilter !== 'Triwulan 3' ? 'text-gray-300' : ''}`}>
                                {formatRupiah(line.paguTw3)}
                              </td>
                              <td className={`py-3 px-2 text-right border-r font-medium ${modalTriwulanFilter !== 'Semua' && modalTriwulanFilter !== 'Triwulan 4' ? 'text-gray-300' : ''}`}>
                                {formatRupiah(line.paguTw4)}
                              </td>
                              
                              {/* Months */}
                              {MONTH_NAMES.map((_, mIndex) => {
                                const m = mIndex + 1;
                                const monthSpjs = lineSpjs.filter(s => parseInt(s.tanggal.split('-')[1], 10) === m);
                                const monthSpent = monthSpjs.reduce((acc, s) => acc + s.nominal, 0);
                                return (
                                  <td key={m} className="py-3 px-1 text-center border-r font-bold text-amber-600 bg-amber-50/10">
                                    {monthSpent > 0 ? formatRupiah(monthSpent) : '—'}
                                  </td>
                                );
                              })}
                              
                              <td className="py-3 px-4 text-right font-extrabold text-emerald-600 bg-emerald-50/10">
                                {formatRupiah(sisaLinePagu)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-gray-400 font-bold bg-gray-50 h-full">
                    <svg className="h-16 w-16 text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v16.5c0 .621.504 1.125 1.125 1.125h14.25c.621 0 1.125-.504 1.125-1.125V3M3.75 3h16.5M3.75 3a1.125 1.125 0 011.125-1.125h14.25c.621 0 1.125.504 1.125 1.125M7.5 12h9m-9-3h9m-9 6h9" />
                    </svg>
                    Tabel data telah disembunyikan atas permintaan Anda.
                  </div>
                )}
              </div>

              {/* FOOTER ACTIONS */}
              <div className="flex justify-end pt-4 border-t mt-4 flex-shrink-0">
                <button 
                  onClick={() => setIsDetailModalOpen(false)}
                  className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition shadow-sm"
                >
                  Tutup
                </button>
              </div>

            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default App;
