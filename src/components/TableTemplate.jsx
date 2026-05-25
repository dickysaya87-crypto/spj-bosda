import React from 'react';
import {
  IconClock, IconMapPin, IconGripVertical,
  IconClipboardCheck, IconEdit, IconTrash
} from './Icons';
import { formatRupiah } from '../utils/helpers';

const TableTemplate = ({
  data, showVerifyAction, isDraggable,
  onDragStart, onDragOver, onDrop, onDragEnd, draggedId,
  requiresPicLock, currentPic,
  onVerify, onEdit, onDelete
}) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left border-collapse bg-white rounded-xl shadow-sm">
      <thead>
        <tr className="bg-gray-50 border-b border-gray-200 text-sm text-gray-600">
          {isDraggable && <th className="p-4 font-semibold w-10"></th>}
          <th className="p-4 font-semibold">ID &amp; Tgl Update</th>
          <th className="p-4 font-semibold">Instansi &amp; Triwulan</th>
          <th className="p-4 font-semibold">Nominal &amp; Rincian</th>
          <th className="p-4 font-semibold">Status</th>
          <th className="p-4 font-semibold text-right min-w-[180px]">Aksi</th>
        </tr>
      </thead>
      <tbody className="text-sm">
        {data.length === 0
          ? (
            <tr>
              <td colSpan={isDraggable ? 6 : 5} className="p-8 text-center text-gray-500">
                Tidak ada data.
              </td>
            </tr>
          )
          : data.map((spj) => (
            <tr
              key={spj.id}
              className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${isDraggable ? 'cursor-move' : ''} ${draggedId === spj.id ? 'opacity-50 bg-blue-50' : ''}`}
              draggable={isDraggable}
              onDragStart={isDraggable ? (e) => onDragStart(e, spj.id) : undefined}
              onDragOver={isDraggable ? onDragOver : undefined}
              onDrop={isDraggable ? (e) => onDrop(e, spj.id) : undefined}
              onDragEnd={isDraggable ? onDragEnd : undefined}
            >
              {isDraggable && (
                <td className="p-4 text-gray-400">
                  <IconGripVertical size={18} />
                </td>
              )}
              <td className="p-4 font-medium text-gray-800">
                {spj.id}<br />
                <span className="text-xs text-gray-500 font-normal flex items-center mt-1">
                  <IconClock size={12} className="mr-1" />{spj.tanggal}
                </span>
              </td>
              <td className="p-4 font-medium text-gray-800">
                {spj.sekolah}<br />
                <span className="text-xs text-gray-500 font-normal flex items-center mt-1">
                  <IconMapPin size={12} className="mr-1" />
                  Kec. {spj.kecamatan} (PIC: {spj.pic}) &bull; {spj.triwulan}
                </span>
              </td>
              <td className="p-4 max-w-xs">
                <div className="font-bold text-blue-700">{formatRupiah(spj.nominal)}</div>
                <div className="text-xs text-gray-500 truncate mt-1" title={spj.rincian}>{spj.rincian}</div>
              </td>
              <td className="p-4">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  spj.status === 'Siap Cair' ? 'bg-green-100 text-green-800'
                  : spj.status === 'Revisi' ? 'bg-red-100 text-red-800'
                  : spj.status === 'Menunggu Verifikasi' ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-gray-100 text-gray-800'
                }`}>
                  {spj.status}
                </span>
                {spj.catatan && (
                  <div className="text-xs text-red-500 mt-1 max-w-[150px]">{spj.catatan}</div>
                )}
              </td>
              <td className="p-4 text-right">
                {requiresPicLock && currentPic !== spj.pic
                  ? (
                    <span className="text-xs font-semibold text-gray-500 italic bg-gray-100 px-3 py-1.5 rounded-lg border border-gray-200 inline-block text-center w-full">
                      Aksi Terkunci
                    </span>
                  )
                  : (
                    <div className="flex justify-end space-x-1.5 flex-wrap gap-y-1">
                      {showVerifyAction && (
                        <button
                          onClick={() => onVerify(spj)}
                          className="bg-blue-50 text-blue-600 hover:bg-blue-100 px-2 py-1.5 rounded text-xs font-bold inline-flex items-center transition"
                        >
                          <IconClipboardCheck size={14} className="mr-1 hidden sm:block" /> Koreksi
                        </button>
                      )}
                      <button
                        onClick={() => onEdit(spj)}
                        className="bg-amber-50 text-amber-600 hover:bg-amber-100 px-2 py-1.5 rounded text-xs font-bold inline-flex items-center transition"
                      >
                        <IconEdit size={14} className="mr-1 hidden sm:block" /> Edit
                      </button>
                      <button
                        onClick={() => onDelete(spj.id)}
                        className="bg-red-50 text-red-600 hover:bg-red-100 px-2 py-1.5 rounded text-xs font-bold inline-flex items-center transition"
                      >
                        <IconTrash size={14} className="mr-1 hidden sm:block" /> Hapus
                      </button>
                    </div>
                  )
                }
              </td>
            </tr>
          ))
        }
      </tbody>
    </table>
  </div>
);

export default TableTemplate;
