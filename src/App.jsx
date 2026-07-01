import React, { useState, useEffect } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { supabase } from './lib/supabaseClient'
import { PlusCircle, Trash2, Edit2, ArrowUpRight, ArrowDownRight, Wallet, LogOut, LayoutDashboard, ReceiptText, Lock } from 'lucide-react'

// Sub-komponen Dashboard
function DashboardView({ setActiveTab }) {
  const { profile, user, refreshProfile } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  
  // State Edit Budget
  const [isEditingBudget, setIsEditingBudget] = useState(false)
  const [newBudgetVal, setNewBudgetVal] = useState(profile?.monthly_budget || 5000000)

  // Sync newBudgetVal with profile data when it loads
  useEffect(() => {
    if (profile?.monthly_budget) {
      setNewBudgetVal(profile.monthly_budget)
    }
  }, [profile])

  const monthlyBudget = profile?.monthly_budget || 5000000

  const handleUpdateBudget = async (e) => {
    e.preventDefault()
    if (!newBudgetVal || Number(newBudgetVal) <= 0) {
      alert('Batas anggaran harus bernilai positif!')
      return
    }
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ monthly_budget: parseFloat(newBudgetVal) })
        .eq('id', user.id)
      
      if (error) throw error
      await refreshProfile()
      setIsEditingBudget(false)
    } catch (err) {
      alert('Gagal memperbarui anggaran: ' + err.message)
    }
  }

  // Ambil data dari Supabase
  useEffect(() => {
    async function fetchData() {
      if (!user) return
      try {
        setLoading(true)
        // Ambil Transaksi
        const { data: transData, error: transError } = await supabase
          .from('transactions')
          .select('*, categories(*)')
          .order('transaction_date', { ascending: false })
        
        if (!transError) setTransactions(transData || [])

        // Ambil Kategori
        const { data: catData, error: catError } = await supabase
          .from('categories')
          .select('*')
        
        if (!catError) setCategories(catData || [])
      } catch (err) {
        console.error('Error fetching data:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [user])

  // Hitung total pemasukan & pengeluaran untuk bulan berjalan
  const currentMonth = new Date().getMonth()
  const currentYear = new Date().getFullYear()

  const currentMonthTrans = transactions.filter(t => {
    const d = new Date(t.transaction_date)
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear
  })

  const totalIncome = currentMonthTrans
    .filter(t => t.categories?.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0)

  const totalExpense = currentMonthTrans
    .filter(t => t.categories?.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0)

  const netBalance = totalIncome - totalExpense
  const progressPercent = Math.min((totalExpense / monthlyBudget) * 100, 100)

  const formatRupiah = (val) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val)
  }

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h2>Halo, {profile?.full_name || 'Pengguna'} 👋</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Berikut ringkasan arus kas Anda bulan ini.</p>
        </div>
        <div className="card" style={{ padding: '12px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Wallet size={18} color="var(--color-primary)" />
          <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Tenant ID: {user?.id.substring(0, 8)}...</span>
        </div>
      </div>

      {/* Kartu Ringkasan Keuangan */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        
        {/* Total Saldo Bersih */}
        <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Saldo Bersih Bulan Ini</span>
            <div style={{ background: 'rgba(99, 102, 241, 0.15)', padding: '6px', borderRadius: '8px' }}>
              <Wallet size={20} color="var(--color-primary)" />
            </div>
          </div>
          <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>{formatRupiah(netBalance)}</h1>
          <p style={{ color: netBalance >= 0 ? 'var(--color-success)' : 'var(--color-error)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
            {netBalance >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {netBalance >= 0 ? 'Surplus Finansial' : 'Defisit Finansial'}
          </p>
        </div>

        {/* Total Pemasukan */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Total Pemasukan (In)</span>
            <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '6px', borderRadius: '8px' }}>
              <ArrowUpRight size={20} color="var(--color-success)" />
            </div>
          </div>
          <h1 style={{ fontSize: '2rem', marginBottom: '8px', color: 'var(--color-success)' }}>{formatRupiah(totalIncome)}</h1>
          <span className="badge badge-income">Bulan Ini</span>
        </div>

        {/* Total Pengeluaran */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Total Pengeluaran (Out)</span>
            <div style={{ background: 'rgba(244, 63, 94, 0.15)', padding: '6px', borderRadius: '8px' }}>
              <ArrowDownRight size={20} color="var(--color-error)" />
            </div>
          </div>
          <h1 style={{ fontSize: '2rem', marginBottom: '8px', color: 'var(--color-error)' }}>{formatRupiah(totalExpense)}</h1>
          <span className="badge badge-expense">Bulan Ini</span>
        </div>

      </div>

      {/* Indikator Limit Anggaran */}
      <div className="card" style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem' }}>Batas Anggaran Bulanan</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              Pemakaian: <strong>{formatRupiah(totalExpense)}</strong> dari <strong>{formatRupiah(monthlyBudget)}</strong>
              <button 
                className="btn btn-secondary" 
                style={{ padding: '2px 8px', fontSize: '0.75rem', borderRadius: '4px' }}
                onClick={() => setIsEditingBudget(true)}
              >
                Ubah
              </button>
            </p>
          </div>
          <span style={{ 
            fontWeight: 700, 
            color: progressPercent >= 90 ? 'var(--color-error)' : progressPercent >= 70 ? 'var(--color-warning)' : 'var(--color-primary)' 
          }}>
            {progressPercent.toFixed(0)}%
          </span>
        </div>
        
        <div className="progress-container">
          <div 
            className="progress-bar" 
            style={{ 
              width: `${progressPercent}%`,
              background: progressPercent >= 90 ? 'var(--grad-expense)' : progressPercent >= 70 ? 'var(--color-warning)' : 'var(--grad-primary)'
            }} 
          />
        </div>

        {progressPercent >= 100 && (
          <div style={{ marginTop: '12px', color: 'var(--color-error)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            ⚠️ Anda telah melebihi batas anggaran bulanan yang direncanakan!
          </div>
        )}
      </div>

      {/* Modal Edit Anggaran */}
      {isEditingBudget && (
        <div className="modal-overlay" onClick={() => setIsEditingBudget(false)}>
          <div className="card modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: '16px' }}>Ubah Batas Anggaran Bulanan</h3>
            <form onSubmit={handleUpdateBudget}>
              <div className="form-group">
                <label className="form-label">Batas Anggaran Baru (Rupiah)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={newBudgetVal} 
                  onChange={(e) => setNewBudgetVal(e.target.value)}
                  placeholder="Contoh: 7500000"
                  required 
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsEditingBudget(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ringkasan Transaksi Terakhir */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3>Transaksi Terakhir</h3>
          <button className="btn btn-secondary" onClick={() => setActiveTab('transactions')}>
            Lihat Semua
          </button>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>Memuat data transaksi...</p>
        ) : currentMonthTrans.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px 20px' }}>
            <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>Belum ada transaksi di bulan ini.</p>
            <button className="btn btn-primary" onClick={() => setActiveTab('transactions')}>
              Tambah Transaksi Pertama
            </button>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Kategori</th>
                  <th>Deskripsi</th>
                  <th>Tipe</th>
                  <th>Nominal</th>
                </tr>
              </thead>
              <tbody>
                {currentMonthTrans.slice(0, 5).map(t => (
                  <tr key={t.id}>
                    <td>{new Date(t.transaction_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</td>
                    <td>{t.categories?.name || 'Umum'}</td>
                    <td>{t.description || '-'}</td>
                    <td>
                      <span className={`badge ${t.categories?.type === 'income' ? 'badge-income' : 'badge-expense'}`}>
                        {t.categories?.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: t.categories?.type === 'income' ? 'var(--color-success)' : 'var(--color-error)' }}>
                      {t.categories?.type === 'income' ? '+' : '-'} {formatRupiah(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// Sub-komponen Manajemen Transaksi
function TransactionsView() {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  
  // State Form Transaksi Baru
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // State Edit Transaksi
  const [editingTransaction, setEditingTransaction] = useState(null)
  const [editAmount, setEditAmount] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editCategoryId, setEditCategoryId] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editError, setEditError] = useState('')
  const [editSaving, setEditSaving] = useState(false)

  // Sync form edit saat transaksi dipilih
  useEffect(() => {
    if (editingTransaction) {
      setEditAmount(editingTransaction.amount)
      setEditDate(editingTransaction.transaction_date)
      setEditCategoryId(editingTransaction.category_id)
      setEditDescription(editingTransaction.description || '')
      setEditError('')
    }
  }, [editingTransaction])

  // State Kategori Baru
  const [newCatName, setNewCatName] = useState('')
  const [newCatType, setNewCatType] = useState('expense')
  const [catSaving, setCatSaving] = useState(false)

  // State Filter
  const [filterType, setFilterType] = useState('all')

  const fetchData = async () => {
    if (!user) return
    try {
      setLoading(true)
      
      // Ambil kategori
      const { data: catData, error: catError } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true })
      
      if (!catError) {
        setCategories(catData || [])
        if (catData && catData.length > 0) setCategoryId(catData[0].id)
      }

      // Ambil transaksi
      const { data: transData, error: transError } = await supabase
        .from('transactions')
        .select('*, categories(*)')
        .order('transaction_date', { ascending: false })
      
      if (!transError) setTransactions(transData || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user])

  const handleAddTransaction = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!amount || Number(amount) <= 0) {
      setFormError('Nominal transaksi harus bernilai positif!')
      return
    }
    if (!categoryId) {
      setFormError('Silakan pilih kategori terlebih dahulu!')
      return
    }

    try {
      setSaving(true)
      const { error } = await supabase.from('transactions').insert({
        user_id: user.id, // Supabase RLS Policy check
        category_id: categoryId,
        amount: parseFloat(amount),
        transaction_date: date,
        description: description,
      })

      if (error) throw error

      // Reset form
      setAmount('')
      setDescription('')
      fetchData()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleAddCategory = async (e) => {
    e.preventDefault()
    if (!newCatName.trim()) return

    try {
      setCatSaving(true)
      const { error } = await supabase.from('categories').insert({
        user_id: user.id,
        name: newCatName.trim(),
        type: newCatType
      })

      if (error) throw error
      setNewCatName('')
      fetchData()
    } catch (err) {
      alert(err.message)
    } finally {
      setCatSaving(false)
    }
  }

  const handleDeleteTransaction = async (id) => {
    if (!confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) return
    try {
      const { error } = await supabase.from('transactions').delete().eq('id', id)
      if (error) throw error
      fetchData()
    } catch (err) {
      alert(err.message)
    }
  }

  const handleUpdateTransaction = async (e) => {
    e.preventDefault()
    setEditError('')
    if (!editAmount || Number(editAmount) <= 0) {
      setEditError('Nominal transaksi harus bernilai positif!')
      return
    }
    if (!editCategoryId) {
      setEditError('Silakan pilih kategori terlebih dahulu!')
      return
    }

    try {
      setEditSaving(true)
      const { error } = await supabase
        .from('transactions')
        .update({
          amount: parseFloat(editAmount),
          transaction_date: editDate,
          category_id: editCategoryId,
          description: editDescription,
        })
        .eq('id', editingTransaction.id)

      if (error) throw error
      setEditingTransaction(null)
      fetchData()
    } catch (err) {
      setEditError(err.message)
    } finally {
      setEditSaving(false)
    }
  }

  const filteredTransactions = transactions.filter(t => {
    if (filterType === 'all') return true
    return t.categories?.type === filterType
  })

  const formatRupiah = (val) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val)
  }

  return (
    <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '30px' }}>
      
      {/* Kolom Formulir Transaksi & Kategori */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
        
        {/* Tambah Transaksi */}
        <div className="card">
          <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PlusCircle size={20} color="var(--color-primary)" />
            Catat Transaksi Baru
          </h3>
          
          {formError && (
            <div style={{ padding: '10px 14px', background: 'rgba(244,63,94,0.15)', border: '1px solid var(--color-error)', borderRadius: '8px', color: 'var(--color-error)', fontSize: '0.85rem', marginBottom: '16px' }}>
              {formError}
            </div>
          )}

          <form onSubmit={handleAddTransaction}>
            <div className="form-group">
              <label className="form-label">Nominal (Rupiah)*</label>
              <input 
                type="number" 
                className="form-input" 
                placeholder="Contoh: 50000" 
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Tanggal*</label>
              <input 
                type="date" 
                className="form-input" 
                value={date}
                onChange={e => setDate(e.target.value)}
                required 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Kategori*</label>
              <select 
                className="form-input" 
                value={categoryId} 
                onChange={e => setCategoryId(e.target.value)}
                required
              >
                {categories.length === 0 ? (
                  <option value="">-- Belum ada kategori --</option>
                ) : (
                  categories.map(c => (
                    <option key={c.id} value={c.id}>
                      [{c.type === 'income' ? 'Masuk' : 'Keluar'}] {c.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Catatan/Keterangan</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Belanja mingguan, bonus dll." 
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
            </button>
          </form>
        </div>

        {/* Tambah Kategori Kustom */}
        <div className="card">
          <h3 style={{ marginBottom: '16px' }}>Buat Kategori Baru</h3>
          <form onSubmit={handleAddCategory}>
            <div className="form-group">
              <label className="form-label">Nama Kategori</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Transportasi, Gaji, dll." 
                value={newCatName}
                onChange={e => setNewCatName(e.target.value)}
                required 
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Tipe Kategori</label>
              <div style={{ display: 'flex', gap: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="cat_type" 
                    value="expense" 
                    checked={newCatType === 'expense'} 
                    onChange={() => setNewCatType('expense')} 
                  />
                  Pengeluaran
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="cat_type" 
                    value="income" 
                    checked={newCatType === 'income'} 
                    onChange={() => setNewCatType('income')} 
                  />
                  Pemasukan
                </label>
              </div>
            </div>

            <button type="submit" className="btn btn-secondary" style={{ width: '100%' }} disabled={catSaving}>
              {catSaving ? 'Menyimpan...' : 'Tambah Kategori'}
            </button>
          </form>
        </div>

      </div>

      {/* Kolom Riwayat Transaksi */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <h3>Riwayat Transaksi</h3>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              className={`btn btn-secondary ${filterType === 'all' ? 'btn-primary' : ''}`} 
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => setFilterType('all')}
            >
              Semua
            </button>
            <button 
              className={`btn btn-secondary ${filterType === 'income' ? 'btn-primary' : ''}`} 
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => setFilterType('income')}
            >
              Masuk
            </button>
            <button 
              className={`btn btn-secondary ${filterType === 'expense' ? 'btn-primary' : ''}`} 
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => setFilterType('expense')}
            >
              Keluar
            </button>
          </div>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>Memuat riwayat transaksi...</p>
        ) : filteredTransactions.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px 0' }}>Tidak ada transaksi yang cocok.</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Kategori</th>
                  <th>Keterangan</th>
                  <th>Nominal</th>
                  <th style={{ width: '100px' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map(t => (
                  <tr key={t.id}>
                    <td>{new Date(t.transaction_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</td>
                    <td>
                      <span className={`badge ${t.categories?.type === 'income' ? 'badge-income' : 'badge-expense'}`}>
                        {t.categories?.name || 'Umum'}
                      </span>
                    </td>
                    <td>{t.description || '-'}</td>
                    <td style={{ fontWeight: 600, color: t.categories?.type === 'income' ? 'var(--color-success)' : 'var(--color-error)' }}>
                      {t.categories?.type === 'income' ? '+' : '-'} {formatRupiah(t.amount)}
                    </td>
                    <td style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <button 
                        onClick={() => setEditingTransaction(t)} 
                        style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '4px' }}
                        title="Ubah Transaksi"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteTransaction(t.id)} 
                        style={{ background: 'none', border: 'none', color: 'var(--color-error)', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '4px' }}
                        title="Hapus Transaksi"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Edit Transaksi */}
      {editingTransaction && (
        <div className="modal-overlay" onClick={() => setEditingTransaction(null)}>
          <div className="card modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Edit2 size={20} color="var(--color-primary)" />
              Ubah Detail Transaksi
            </h3>
            
            {editError && (
              <div style={{ padding: '10px 14px', background: 'rgba(244,63,94,0.15)', border: '1px solid var(--color-error)', borderRadius: '8px', color: 'var(--color-error)', fontSize: '0.85rem', marginBottom: '16px' }}>
                {editError}
              </div>
            )}

            <form onSubmit={handleUpdateTransaction}>
              <div className="form-group">
                <label className="form-label">Nominal (Rupiah)*</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={editAmount}
                  onChange={e => setEditAmount(e.target.value)}
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Tanggal*</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={editDate}
                  onChange={e => setEditDate(e.target.value)}
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Kategori*</label>
                <select 
                  className="form-input" 
                  value={editCategoryId} 
                  onChange={e => setEditCategoryId(e.target.value)}
                  required
                >
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>
                      [{c.type === 'income' ? 'Masuk' : 'Keluar'}] {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Catatan/Keterangan</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={editDescription}
                  onChange={e => setEditDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingTransaction(null)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={editSaving}>
                  {editSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}

// Komponen Gerbang Auth (Login / Register)
function AuthScreen() {
  const { signIn, signUp } = useAuth()
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const [infoMsg, setInfoMsg] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setInfoMsg('')
    setLoading(true)

    try {
      if (isLogin) {
        await signIn(email, password)
      } else {
        await signUp(email, password, fullName)
        setInfoMsg('Pendaftaran berhasil! Silakan cek email Anda untuk konfirmasi (atau langsung login jika konfirmasi dinonaktifkan).')
        setIsLogin(true)
      }
    } catch (err) {
      setErrorMsg(err.message || 'Terjadi kesalahan sistem.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrapper animate-fade-in">
      <div className="card auth-card">
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ 
            display: 'inline-flex', 
            background: 'var(--grad-primary)', 
            padding: '12px', 
            borderRadius: '16px', 
            marginBottom: '16px',
            boxShadow: 'var(--shadow-glow)'
          }}>
            <Lock size={28} color="#fff" />
          </div>
          <h2>{isLogin ? 'Masuk ke Platform' : 'Daftar Tenant Baru'}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '6px' }}>
            {isLogin ? 'Akses ruang isolasi finansial terenkripsi Anda' : 'Buat ruang kerja finansial multi-tenant yang aman'}
          </p>
        </div>

        {errorMsg && (
          <div style={{ padding: '12px', background: 'rgba(244,63,94,0.15)', border: '1px solid var(--color-error)', borderRadius: '8px', color: 'var(--color-error)', fontSize: '0.85rem', marginBottom: '16px' }}>
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div style={{ padding: '12px', background: 'rgba(16,185,129,0.15)', border: '1px solid var(--color-success)', borderRadius: '8px', color: 'var(--color-success)', fontSize: '0.85rem', marginBottom: '16px' }}>
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label className="form-label">Nama Lengkap</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Budi Setiawan" 
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                required 
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Alamat Email</label>
            <input 
              type="email" 
              className="form-input" 
              placeholder="nama@perusahaan.com" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              required 
            />
          </div>

          <div className="form-group">
            <label className="form-label">Kata Sandi</label>
            <input 
              type="password" 
              className="form-input" 
              placeholder="••••••••" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              required 
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }} disabled={loading}>
            {loading ? 'Memproses...' : isLogin ? 'Masuk Sekarang' : 'Daftar Sekarang'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.875rem' }}>
          <span style={{ color: 'var(--text-muted)' }}>
            {isLogin ? 'Belum memiliki akun? ' : 'Sudah memiliki akun? '}
          </span>
          <button 
            onClick={() => { setIsLogin(!isLogin); setErrorMsg(''); setInfoMsg(''); }}
            style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontWeight: 600, cursor: 'pointer' }}
          >
            {isLogin ? 'Daftar' : 'Masuk'}
          </button>
        </div>
      </div>
    </div>
  )
}

// App Utama dengan Layouting & Routing Tab
function MainAppContent() {
  const { user, loading, signOut } = useAuth()
  const [activeTab, setActiveTab] = useState('dashboard')

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: '16px' }}>
        <div style={{ 
          width: '40px', 
          height: '40px', 
          border: '4px solid rgba(99,102,241,0.1)', 
          borderTopColor: 'var(--color-primary)', 
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Menghubungkan ke ruang isolasi data...</p>
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        `}} />
      </div>
    )
  }

  if (!user) {
    return <AuthScreen />
  }

  return (
    <div className="app-container">
      {/* Navigation Bar */}
      <nav className="navbar">
        <div className="container navbar-container">
          <div className="logo" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Wallet size={24} color="var(--color-primary)" />
            <span>FinaSaaS MVP</span>
          </div>
          
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              className={`btn ${activeTab === 'dashboard' ? 'btn-primary' : 'btn-secondary'}`} 
              onClick={() => setActiveTab('dashboard')}
            >
              <LayoutDashboard size={16} />
              Dashboard
            </button>
            <button 
              className={`btn ${activeTab === 'transactions' ? 'btn-primary' : 'btn-secondary'}`} 
              onClick={() => setActiveTab('transactions')}
            >
              <ReceiptText size={16} />
              Transaksi
            </button>
            <button className="btn btn-secondary" onClick={signOut} title="Keluar dari Akun">
              <LogOut size={16} />
              Keluar
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="container" style={{ flex: 1, padding: '32px 24px' }}>
        {activeTab === 'dashboard' ? (
          <DashboardView setActiveTab={setActiveTab} />
        ) : (
          <TransactionsView />
        )}
      </main>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border-color)', padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        <div className="container">
          &copy; {new Date().getFullYear()} FinaSaaS. Semua Data Terisolasi secara Kriptografis (Multi-Tenant).
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  )
}
