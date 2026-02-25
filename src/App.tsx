import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  History, 
  LayoutDashboard, 
  DollarSign, 
  Calendar, 
  Briefcase, 
  Tag,
  X,
  Check,
  AlertCircle,
  ArrowLeft,
  Search,
  Filter,
  Download,
  BarChart3,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';

interface Expense {
  id: number;
  description: string;
  amount: number;
  category: string;
  subcategory: string;
  date: string;
  project: string;
  paid: boolean;
  payment_method: string;
  createdAt?: string;
}

interface DeletedExpense extends Expense {
  original_id: number;
  deletedAt: string;
  deletion_reason: string;
  deleted_by: string;
}

interface Project {
  id: number;
  name: string;
  city: string;
  project_code: string;
  createdAt: string;
}

interface DeletedProject extends Project {
  original_id: number;
  deletedAt: string;
  deletion_reason: string;
  deleted_by: string;
}

const CATEGORIES = [
  'Materiais',
  'Mão de Obra',
  'Equipamentos',
  'Transporte',
  'Outros'
];

const SUB_CATEGORIES: Record<string, string[]> = {
  'Materiais': ['Materiais Civis', 'Materiais Elétricos', 'Hidráulicos', 'Pintura', 'Ferramentas', 'Outros'],
  'Mão de Obra': ['Pedreiro', 'Ajudante', 'Eletricista', 'Encanador', 'Pintor', 'Engenharia/Arquitetura', 'Outros'],
  'Equipamentos': ['Aluguel de Máquinas', 'Compra de Equipamentos', 'Manutenção', 'Combustível', 'Outros'],
  'Transporte': ['Frete', 'Combustível', 'Pedágio', 'Manutenção de Veículo', 'Outros'],
  'Outros': ['Taxas/Impostos', 'Escritório', 'Alimentação', 'Diversos']
};

const PAYMENT_METHODS = [
  'Pix',
  'Cartão de Crédito',
  'Cartão de Débito',
  'Boleto',
  'Dinheiro',
  'Transferência'
];

const COLORS = ['#059669', '#2563eb', '#d97706', '#7c3aed', '#db2777'];

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [deletedExpenses, setDeletedExpenses] = useState<DeletedExpense[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [deletedProjects, setDeletedProjects] = useState<DeletedProject[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isProjectFormOpen, setIsProjectFormOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isProjectDeleteModalOpen, setIsProjectDeleteModalOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<number | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<number | null>(null);
  const [deletionReason, setDeletionReason] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [showReports, setShowReports] = useState(false);
  const [showProjects, setShowProjects] = useState(false);
  const [nextProjectCode, setNextProjectCode] = useState('');
  const [historyTab, setHistoryTab] = useState<'excluídas' | 'pagas' | 'obras'>('excluídas');
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Filter state
  const [filters, setFilters] = useState({
    search: '',
    startDate: '',
    endDate: '',
    minAmount: '',
    maxAmount: '',
    category: 'Todas',
    status: 'Pendentes' // 'Pendentes', 'Pagas', 'Excluídas'
  });

  // Form state
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: CATEGORIES[0],
    subcategory: SUB_CATEGORIES[CATEGORIES[0]][0],
    date: new Date().toISOString().split('T')[0],
    project: '',
    paid: false,
    payment_method: PAYMENT_METHODS[0]
  });

  const [projectFormData, setProjectFormData] = useState({
    name: '',
    city: ''
  });

  useEffect(() => {
    fetchExpenses();
    fetchDeletedExpenses();
    fetchProjects();
    fetchDeletedProjects();
  }, []);

  // Sync filters.status with showHistory
  useEffect(() => {
    if (showHistory) {
      setFilters(prev => ({ ...prev, status: historyTab === 'excluídas' ? 'Excluídas' : 'Pagas' }));
    } else if (!showReports) {
      setFilters(prev => ({ ...prev, status: 'Pendentes' }));
    }
  }, [showHistory, historyTab, showReports]);

  const fetchExpenses = async () => {
    try {
      const res = await fetch('/api/expenses');
      const data = await res.json();
      setExpenses(data);
    } catch (err) {
      console.error('Error fetching expenses:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedExpenses = async () => {
    try {
      const res = await fetch('/api/deleted-expenses');
      const data = await res.json();
      setDeletedExpenses(data);
    } catch (err) {
      console.error('Error fetching deleted expenses:', err);
    }
  };

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/projects');
      const data = await res.json();
      setProjects(data);
      if (data.length > 0 && !formData.project) {
        setFormData(prev => ({ ...prev, project: data[0].name }));
      }
    } catch (err) {
      console.error('Error fetching projects:', err);
    }
  };

  const fetchDeletedProjects = async () => {
    try {
      const res = await fetch('/api/deleted-projects');
      const data = await res.json();
      setDeletedProjects(data);
    } catch (err) {
      console.error('Error fetching deleted projects:', err);
    }
  };

  const fetchNextProjectCode = async () => {
    try {
      const res = await fetch('/api/projects/next-code');
      const data = await res.json();
      setNextProjectCode(data.project_code);
    } catch (err) {
      console.error('Error fetching next code:', err);
    }
  };

  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projectFormData)
      });
      if (!res.ok) throw new Error('Falha ao cadastrar obra');
      
      setProjectFormData({ name: '', city: '' });
      setIsProjectFormOpen(false);
      fetchProjects();
    } catch (err) {
      console.error('Error saving project:', err);
      alert('Erro ao salvar obra.');
    }
  };

  const handleProjectDelete = (id: number) => {
    setProjectToDelete(id);
    setDeletionReason('');
    setIsProjectDeleteModalOpen(true);
  };

  const confirmProjectDelete = async () => {
    if (!projectToDelete) return;
    if (!deletionReason.trim()) {
      alert('O motivo da exclusão é obrigatório.');
      return;
    }

    try {
      const res = await fetch(`/api/projects/${projectToDelete}`, { 
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          reason: deletionReason.trim(),
          user: 'jmateusarbitriumeng@gmail.com'
        })
      });
      if (!res.ok) throw new Error('Falha ao excluir obra');
      
      setIsProjectDeleteModalOpen(false);
      setProjectToDelete(null);
      setDeletionReason('');
      fetchProjects();
      fetchDeletedProjects();
    } catch (err) {
      console.error('Error deleting project:', err);
      alert('Erro ao excluir obra.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...formData,
      amount: parseFloat(formData.amount)
    };

    try {
      if (editingExpense) {
        await fetch(`/api/expenses/${editingExpense.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        await fetch('/api/expenses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
      
      setFormData({
        description: '',
        amount: '',
        category: CATEGORIES[0],
        subcategory: SUB_CATEGORIES[CATEGORIES[0]][0],
        date: new Date().toISOString().split('T')[0],
        project: projects.length > 0 ? projects[0].name : '',
        paid: false,
        payment_method: PAYMENT_METHODS[0]
      });
      setEditingExpense(null);
      setIsFormOpen(false);
      fetchExpenses();
    } catch (err) {
      console.error('Error saving expense:', err);
    }
  };

  const handleDeleteClick = (id: number) => {
    setExpenseToDelete(id);
    setDeletionReason('');
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!expenseToDelete) return;
    if (!deletionReason.trim()) {
      alert('O motivo da exclusão é obrigatório.');
      return;
    }

    try {
      const res = await fetch(`/api/expenses/${expenseToDelete}`, { 
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          reason: deletionReason.trim(),
          user: 'jmateusarbitriumeng@gmail.com'
        })
      });
      if (!res.ok) throw new Error('Falha ao excluir');
      
      setIsDeleteModalOpen(false);
      setExpenseToDelete(null);
      setDeletionReason('');
      fetchExpenses();
      fetchDeletedExpenses();
    } catch (err) {
      console.error('Error deleting expense:', err);
      alert('Erro ao excluir despesa. Verifique o console.');
    }
  };

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setFormData({
      description: expense.description,
      amount: expense.amount.toString(),
      category: expense.category,
      subcategory: expense.subcategory || SUB_CATEGORIES[expense.category]?.[0] || 'Geral',
      date: expense.date,
      project: expense.project,
      paid: !!expense.paid,
      payment_method: expense.payment_method || PAYMENT_METHODS[0]
    });
    setIsFormOpen(true);
  };

  // Filtering Logic
  const filteredData = useMemo(() => {
    let source: Expense[] = [];
    if (filters.status === 'Excluídas') {
      source = deletedExpenses;
    } else if (filters.status === 'Pagas') {
      source = expenses.filter(e => e.paid);
    } else {
      source = expenses.filter(e => !e.paid);
    }
    
    return source.filter(item => {
      const matchesSearch = item.description.toLowerCase().includes(filters.search.toLowerCase()) || 
                           item.project.toLowerCase().includes(filters.search.toLowerCase());
      const matchesCategory = filters.category === 'Todas' || item.category === filters.category;
      const matchesMinAmount = filters.minAmount === '' || item.amount >= parseFloat(filters.minAmount);
      const matchesMaxAmount = filters.maxAmount === '' || item.amount <= parseFloat(filters.maxAmount);
      const matchesStartDate = filters.startDate === '' || item.date >= filters.startDate;
      const matchesEndDate = filters.endDate === '' || item.date <= filters.endDate;

      return matchesSearch && matchesCategory && matchesMinAmount && matchesMaxAmount && matchesStartDate && matchesEndDate;
    });
  }, [expenses, deletedExpenses, filters]);

  // Report Data Logic
  const reportData = useMemo(() => {
    const dataByCategory = CATEGORIES.map(cat => ({
      name: cat,
      value: expenses.filter(e => e.category === cat).reduce((sum, e) => sum + e.amount, 0)
    })).filter(d => d.value > 0);

    const dataByMonth = expenses.reduce((acc: any, exp) => {
      const month = exp.date.substring(0, 7); // YYYY-MM
      if (!acc[month]) acc[month] = 0;
      acc[month] += exp.amount;
      return acc;
    }, {});

    const chartDataByMonth = Object.keys(dataByMonth).sort().map(month => ({
      month,
      amount: dataByMonth[month]
    }));

    const dataByProject = projects.map(p => ({
      name: p.name,
      code: p.project_code,
      value: expenses.filter(e => e.project === p.name).reduce((sum, e) => sum + e.amount, 0)
    })).filter(d => d.value > 0).sort((a, b) => b.value - a.value);

    return { dataByCategory, chartDataByMonth, dataByProject };
  }, [expenses, projects]);

  const exportToCSV = () => {
    // Only export active expenses (Pendentes or Pagas)
    const exportData = expenses.filter(item => {
      const matchesSearch = item.description.toLowerCase().includes(filters.search.toLowerCase()) || 
                           item.project.toLowerCase().includes(filters.search.toLowerCase());
      const matchesCategory = filters.category === 'Todas' || item.category === filters.category;
      const matchesMinAmount = filters.minAmount === '' || item.amount >= parseFloat(filters.minAmount);
      const matchesMaxAmount = filters.maxAmount === '' || item.amount <= parseFloat(filters.maxAmount);
      const matchesStartDate = filters.startDate === '' || item.date >= filters.startDate;
      const matchesEndDate = filters.endDate === '' || item.date <= filters.endDate;

      return matchesSearch && matchesCategory && matchesMinAmount && matchesMaxAmount && matchesStartDate && matchesEndDate;
    });

    const headers = ['Data', 'Descrição', 'Valor', 'Obra', 'ID Obra', 'Categoria', 'Subcategoria', 'Forma de Pagamento', 'Status do Pagamento'];
    const rows = exportData.map(item => {
      const project = projects.find(p => p.name === item.project);
      return [
        item.date,
        item.description,
        item.amount.toFixed(2).replace('.', ','),
        item.project,
        project ? project.project_code : '-',
        item.category,
        item.subcategory || 'Geral',
        item.payment_method || 'Pix',
        item.paid ? 'Paga' : 'Pendente'
      ];
    });

    const csvContent = "\uFEFF" + [
      headers.join(';'),
      ...rows.map(row => row.map(cell => `${cell}`).join(';'))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `relatorio_despesas_ativas_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalExpenses = expenses.filter(e => !e.paid).reduce((sum, exp) => sum + exp.amount, 0);

  const paymentMethodStats = useMemo(() => {
    const stats = PAYMENT_METHODS.map(method => {
      const filtered = expenses.filter(e => !e.paid && e.payment_method === method);
      return {
        method,
        count: filtered.length,
        total: filtered.reduce((sum, e) => sum + e.amount, 0)
      };
    }).filter(s => s.count > 0);
    return stats;
  }, [expenses]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setShowReports(false); setShowHistory(false); setShowProjects(false); }}>
            <div className="bg-emerald-600 p-2 rounded-lg">
              <Briefcase className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">
              Construtora <span className="text-emerald-600">ProBuild</span>
            </h1>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => { setShowReports(false); setShowHistory(false); setShowProjects(false); }}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${!showReports && !showHistory && !showProjects ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Página Inicial
            </button>
            <button 
              onClick={() => { setShowProjects(!showProjects); setShowReports(false); setShowHistory(false); }}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${showProjects ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <Briefcase className="w-4 h-4" />
              Obras
            </button>
            <button 
              onClick={() => { setShowReports(!showReports); setShowHistory(false); setShowProjects(false); }}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${showReports ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <BarChart3 className="w-4 h-4" />
              Relatórios
            </button>
            <button 
              onClick={() => { setShowHistory(!showHistory); setShowReports(false); setShowProjects(false); }}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${showHistory ? 'bg-slate-100 text-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <History className="w-4 h-4" />
              Histórico
            </button>
            <button 
              onClick={() => {
                setEditingExpense(null);
                setFormData({
                  description: '',
                  amount: '',
                  category: CATEGORIES[0],
                  subcategory: SUB_CATEGORIES[CATEGORIES[0]][0],
                  date: new Date().toISOString().split('T')[0],
                  project: projects.length > 0 ? projects[0].name : '',
                  paid: false,
                  payment_method: PAYMENT_METHODS[0]
                });
                setIsFormOpen(true);
              }}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-all shadow-sm active:scale-95"
            >
              <Plus className="w-4 h-4" />
              Nova Despesa
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showProjects ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Gerenciamento de Obras</h2>
                <p className="text-slate-500">Cadastre e gerencie as obras da construtora</p>
              </div>
              <button 
                onClick={() => {
                  fetchNextProjectCode();
                  setIsProjectFormOpen(true);
                }}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-all shadow-sm active:scale-95"
              >
                <Plus className="w-4 h-4" />
                Nova Obra
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <motion.div 
                  key={project.id}
                  whileHover={{ y: -4 }}
                  className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-emerald-100 p-2 rounded-lg">
                      <Briefcase className="text-emerald-600 w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full uppercase tracking-wider">
                      {project.project_code}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 mb-1">{project.name}</h3>
                  <p className="text-slate-500 text-sm mb-4 flex items-center gap-1">
                    <Tag className="w-3 h-3" /> {project.city}
                  </p>
                  <div className="flex justify-end border-t border-slate-100 pt-4">
                    <button 
                      onClick={() => handleProjectDelete(project.id)}
                      className="text-red-400 hover:text-red-600 p-2 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
              {projects.length === 0 && (
                <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-dashed border-slate-300">
                  Nenhuma obra cadastrada. Comece adicionando uma nova obra.
                </div>
              )}
            </div>

            {/* Project Modal Form */}
            <AnimatePresence>
              {isProjectFormOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsProjectFormOpen(false)}
                    className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                  />
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
                  >
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <Plus className="w-5 h-5 text-emerald-600" />
                        Cadastrar Nova Obra
                      </h3>
                      <button 
                        onClick={() => setIsProjectFormOpen(false)}
                        className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <form onSubmit={handleProjectSubmit} className="p-6 space-y-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Código da Obra (Automático)</label>
                        <input 
                          disabled
                          type="text"
                          value={nextProjectCode}
                          className="w-full px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-bold cursor-not-allowed"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nome da Obra</label>
                        <input 
                          required
                          type="text"
                          value={projectFormData.name}
                          onChange={e => setProjectFormData({...projectFormData, name: e.target.value})}
                          placeholder="Ex: Edifício Horizonte"
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cidade</label>
                        <input 
                          required
                          type="text"
                          value={projectFormData.city}
                          onChange={e => setProjectFormData({...projectFormData, city: e.target.value})}
                          placeholder="Ex: São Paulo - SP"
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                        />
                      </div>

                      <div className="flex gap-3 pt-2">
                        <button 
                          type="button"
                          onClick={() => setIsProjectFormOpen(false)}
                          className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-medium hover:bg-slate-50 transition-colors"
                        >
                          Cancelar
                        </button>
                        <button 
                          type="submit"
                          className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700 transition-colors shadow-sm active:scale-95"
                        >
                          Cadastrar
                        </button>
                      </div>
                    </form>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : showReports ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">Relatórios de Despesas</h2>
              <button 
                onClick={exportToCSV}
                className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-900 transition-colors"
              >
                <Download className="w-4 h-4" />
                Exportar CSV
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Category Summary */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Despesas por Categoria</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={reportData.dataByCategory}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {reportData.dataByCategory.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {reportData.dataByCategory.map((item, index) => (
                    <div key={item.name} className="flex items-center gap-2 text-sm">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                      <span className="text-slate-600">{item.name}:</span>
                      <span className="font-bold text-slate-800">R$ {item.value.toLocaleString('pt-BR')}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Monthly Summary */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Evolução Mensal</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportData.chartDataByMonth}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                      <Tooltip 
                        cursor={{ fill: '#f8fafc' }}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                      />
                      <Bar dataKey="amount" fill="#059669" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Project Summary */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 lg:col-span-2">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Despesas por Obra</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart layout="vertical" data={reportData.dataByProject} margin={{ left: 40, right: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                      <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} width={150} />
                      <Tooltip 
                        cursor={{ fill: '#f8fafc' }}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                      />
                      <Bar dataKey="value" fill="#2563eb" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {reportData.dataByProject.map((item) => (
                    <div key={item.name} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-slate-400 uppercase">{item.code}</span>
                        <span className="text-sm font-bold text-slate-700">{item.name}</span>
                      </div>
                      <span className="text-sm font-bold text-emerald-600">
                        R$ {item.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-8">
            {/* Stats */}
            {!showHistory && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <motion.div 
                  whileHover={{ y: -4 }}
                  className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-emerald-100 p-2 rounded-lg">
                      <DollarSign className="text-emerald-600 w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Pendente</span>
                  </div>
                  <div className="text-3xl font-bold text-slate-900">
                    R$ {totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </motion.div>

                <motion.div 
                  whileHover={{ y: -4 }}
                  className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <DollarSign className="text-blue-600 w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Formas de Pagamento</span>
                  </div>
                  <div className="space-y-2 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                    {paymentMethodStats.length > 0 ? (
                      paymentMethodStats.map(stat => (
                        <div key={stat.method} className="flex justify-between items-center text-sm">
                          <span className="text-slate-600 font-medium">{stat.method}</span>
                          <span className="font-bold text-slate-800">R$ {stat.total.toLocaleString('pt-BR')}</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-sm text-slate-400 italic">Nenhuma pendência</div>
                    )}
                  </div>
                </motion.div>

                <motion.div 
                  whileHover={{ y: -4 }}
                  className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-amber-100 p-2 rounded-lg">
                      <Tag className="text-amber-600 w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Categorias</span>
                  </div>
                  <div className="text-3xl font-bold text-slate-900">
                    {new Set(expenses.map(e => e.category)).size}
                  </div>
                </motion.div>
              </div>
            )}

            {/* Filters & List */}
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <h2 className="text-2xl font-bold text-slate-800">
                    {showHistory ? 'Histórico' : 'Despesas Ativas'}
                  </h2>
                  {showHistory && (
                    <div className="flex gap-2 p-1 bg-slate-200 rounded-lg w-fit">
                      <button 
                        onClick={() => setHistoryTab('excluídas')}
                        className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${historyTab === 'excluídas' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        CONTAS EXCLUÍDAS
                      </button>
                      <button 
                        onClick={() => setHistoryTab('pagas')}
                        className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${historyTab === 'pagas' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        CONTAS PAGAS
                      </button>
                      <button 
                        onClick={() => setHistoryTab('obras')}
                        className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${historyTab === 'obras' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        OBRAS EXCLUÍDAS
                      </button>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 md:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text"
                      placeholder="Buscar por descrição ou projeto..."
                      value={filters.search}
                      onChange={e => setFilters({...filters, search: e.target.value})}
                      className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-sm"
                    />
                  </div>
                  <button 
                    onClick={() => setIsFilterOpen(!isFilterOpen)}
                    className={`p-2 rounded-lg border transition-all ${isFilterOpen ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                  >
                    <Filter className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Advanced Filters Panel */}
              <AnimatePresence>
                {isFilterOpen && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase">Data Inicial</label>
                        <input 
                          type="date"
                          value={filters.startDate}
                          onChange={e => setFilters({...filters, startDate: e.target.value})}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase">Data Final</label>
                        <input 
                          type="date"
                          value={filters.endDate}
                          onChange={e => setFilters({...filters, endDate: e.target.value})}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase">Valor Mínimo</label>
                        <input 
                          type="number"
                          placeholder="R$ 0,00"
                          value={filters.minAmount}
                          onChange={e => setFilters({...filters, minAmount: e.target.value})}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase">Valor Máximo</label>
                        <input 
                          type="number"
                          placeholder="R$ 999.999"
                          value={filters.maxAmount}
                          onChange={e => setFilters({...filters, maxAmount: e.target.value})}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase">Categoria</label>
                        <select 
                          value={filters.category}
                          onChange={e => setFilters({...filters, category: e.target.value})}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                        >
                          <option value="Todas">Todas as Categorias</option>
                          {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase">Status</label>
                        <select 
                          value={filters.status}
                          onChange={e => {
                            setFilters({...filters, status: e.target.value});
                            if (e.target.value === 'Excluídas') {
                              setShowHistory(true);
                              setHistoryTab('excluídas');
                            } else if (e.target.value === 'Pagas') {
                              setShowHistory(true);
                              setHistoryTab('pagas');
                            } else {
                              setShowHistory(false);
                            }
                          }}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                        >
                          <option value="Pendentes">Pendentes</option>
                          <option value="Pagas">Pagas</option>
                          <option value="Excluídas">Excluídas</option>
                        </select>
                      </div>
                      <div className="md:col-span-3 lg:col-span-2 flex items-end">
                        <button 
                          onClick={() => setFilters({
                            search: '',
                            startDate: '',
                            endDate: '',
                            minAmount: '',
                            maxAmount: '',
                            category: 'Todas',
                            status: filters.status
                          })}
                          className="text-sm text-slate-500 hover:text-emerald-600 font-medium transition-colors"
                        >
                          Limpar Filtros
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-x-auto custom-scrollbar">
                {showHistory && historyTab === 'obras' ? (
                  <table className="w-full min-w-max text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Data Exclusão</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Nome da Obra</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Código</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Cidade</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Motivo</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Usuário</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {deletedProjects.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                            Nenhuma obra excluída encontrada.
                          </td>
                        </tr>
                      ) : (
                        deletedProjects.map((project) => (
                          <tr key={project.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-4 text-sm text-slate-500">
                              {new Date(project.deletedAt).toLocaleString('pt-BR')}
                            </td>
                            <td className="px-6 py-4 text-sm font-medium text-slate-700">{project.name}</td>
                            <td className="px-6 py-4 text-sm text-slate-600">{project.project_code}</td>
                            <td className="px-6 py-4 text-sm text-slate-600">{project.city}</td>
                            <td className="px-6 py-4 text-sm text-slate-600 italic">{project.deletion_reason}</td>
                            <td className="px-6 py-4 text-sm text-slate-600">{project.deleted_by}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full min-w-max text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                          {filters.status === 'Excluídas' ? 'Data/Hora Exclusão' : 'Data'}
                        </th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Descrição</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Projeto</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Categoria</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Subcategoria</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Pagamento</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Status</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Valor</th>
                      {filters.status === 'Excluídas' && (
                        <>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Motivo</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Usuário</th>
                        </>
                      )}
                      {filters.status !== 'Excluídas' && (
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Ações</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan={filters.status === 'Excluídas' ? 9 : 7} className="px-6 py-12 text-center text-slate-400">
                          Carregando despesas...
                        </td>
                      </tr>
                    ) : filteredData.length === 0 ? (
                      <tr>
                        <td colSpan={filters.status === 'Excluídas' ? 9 : 7} className="px-6 py-12 text-center text-slate-400">
                          Nenhuma despesa encontrada com os filtros atuais.
                        </td>
                      </tr>
                    ) : (
                      filteredData.map((expense) => (
                        <tr key={expense.id} className="hover:bg-slate-50 transition-colors group">
                          <td className="px-6 py-4 text-sm text-slate-500">
                            {filters.status === 'Excluídas' 
                              ? new Date((expense as DeletedExpense).deletedAt).toLocaleString('pt-BR')
                              : new Date(expense.date).toLocaleDateString('pt-BR')}
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-slate-700">{expense.description}</td>
                          <td className="px-6 py-4 text-sm text-slate-600">
                            {expense.project}
                            {projects.find(p => p.name === expense.project) && (
                              <span className="ml-1 text-[10px] font-bold text-slate-400">
                                ({projects.find(p => p.name === expense.project)?.project_code})
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                              {expense.category}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-600">
                            {expense.subcategory || 'Geral'}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-600">
                            {expense.payment_method || 'Pix'}
                          </td>
                          <td className="px-6 py-4 text-center">
                            {expense.paid ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase tracking-wider">
                                <Check className="w-3 h-3" /> Paga
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-100 text-red-700 text-[10px] font-bold uppercase tracking-wider">
                                <X className="w-3 h-3" /> Pendente
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm font-bold text-slate-900 text-right">
                            R$ {expense.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </td>
                          {filters.status === 'Excluídas' && (
                            <>
                              <td className="px-6 py-4 text-sm text-slate-500">{(expense as DeletedExpense).deletion_reason}</td>
                              <td className="px-6 py-4 text-sm text-slate-500">{(expense as DeletedExpense).deleted_by}</td>
                            </>
                          )}
                          {filters.status !== 'Excluídas' && (
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2 transition-opacity">
                                <button 
                                  onClick={() => handleEdit(expense)}
                                  className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                  title="Editar"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button 
                                  onClick={() => handleDeleteClick(expense.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                  title="Excluir"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>
            </div>
          </div>
        )}
      </main>

      {/* Deletion Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-red-50">
                <h3 className="text-lg font-bold text-red-800 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  Confirmar Exclusão
                </h3>
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="p-1 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-sm text-slate-600">
                  Tem certeza que deseja excluir esta despesa? Ela será movida para o histórico de excluídas.
                </p>
                
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Motivo da Exclusão</label>
                  <textarea 
                    required
                    value={deletionReason}
                    onChange={e => setDeletionReason(e.target.value)}
                    placeholder="Informe o motivo para registro no histórico..."
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all h-24 resize-none"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setIsDeleteModalOpen(false)}
                    className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-medium hover:bg-slate-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={confirmDelete}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors shadow-sm active:scale-95"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Project Deletion Modal */}
      <AnimatePresence>
        {isProjectDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsProjectDeleteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-red-50">
                <h3 className="text-lg font-bold text-red-800 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  Confirmar Exclusão de Obra
                </h3>
                <button 
                  onClick={() => setIsProjectDeleteModalOpen(false)}
                  className="p-1 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-sm text-slate-600">
                  Tem certeza que deseja excluir esta obra? Ela será movida para o histórico de obras excluídas.
                </p>
                
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Motivo da Exclusão</label>
                  <textarea 
                    required
                    value={deletionReason}
                    onChange={e => setDeletionReason(e.target.value)}
                    placeholder="Informe o motivo para registro no histórico..."
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all h-24 resize-none"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setIsProjectDeleteModalOpen(false)}
                    className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-medium hover:bg-slate-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={confirmProjectDelete}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors shadow-sm active:scale-95"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Form */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="text-lg font-bold text-slate-800">
                  {editingExpense ? 'Editar Despesa' : 'Nova Despesa'}
                </h3>
                <button 
                  onClick={() => setIsFormOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Descrição</label>
                  <input 
                    required
                    type="text"
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                    placeholder="Ex: Cimento para fundação"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Valor (R$)</label>
                    <input 
                      required
                      type="number"
                      step="0.01"
                      value={formData.amount}
                      onChange={e => setFormData({...formData, amount: e.target.value})}
                      placeholder="0,00"
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Data</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        required
                        type="date"
                        value={formData.date}
                        onChange={e => setFormData({...formData, date: e.target.value})}
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Projeto / Obra</label>
                    {projects.length === 0 && (
                      <button 
                        type="button"
                        onClick={() => { 
                          setIsFormOpen(false); 
                          setShowProjects(true); 
                          fetchNextProjectCode();
                          setIsProjectFormOpen(true); 
                        }}
                        className="text-[10px] font-bold text-emerald-600 hover:underline"
                      >
                        + Cadastrar Obra
                      </button>
                    )}
                  </div>
                  <select 
                    required
                    value={formData.project}
                    onChange={e => setFormData({...formData, project: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none"
                  >
                    <option value="" disabled>Selecione uma obra...</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.name}>{p.name} ({p.project_code})</option>
                    ))}
                  </select>
                  {projects.length === 0 && (
                    <p className="text-[10px] text-red-500 mt-1 font-medium">
                      Atenção: Você precisa cadastrar uma obra antes de lançar despesas.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Categoria</label>
                    <select 
                      value={formData.category}
                      onChange={e => {
                        const newCat = e.target.value;
                        setFormData({
                          ...formData, 
                          category: newCat,
                          subcategory: SUB_CATEGORIES[newCat][0]
                        });
                      }}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none"
                    >
                      {CATEGORIES.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Subcategoria</label>
                    <select 
                      value={formData.subcategory}
                      onChange={e => setFormData({...formData, subcategory: e.target.value})}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none"
                    >
                      {SUB_CATEGORIES[formData.category].map(sub => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Forma de Pagamento</label>
                  <select 
                    value={formData.payment_method}
                    onChange={e => setFormData({...formData, payment_method: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none"
                  >
                    {PAYMENT_METHODS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex-1">
                    <h4 className="text-sm font-bold text-slate-800">Status de Pagamento</h4>
                    <p className="text-xs text-slate-500">A despesa já foi quitada?</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, paid: !formData.paid})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${formData.paid ? 'bg-emerald-600' : 'bg-slate-300'}`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${formData.paid ? 'translate-x-6' : 'translate-x-1'}`}
                    />
                  </button>
                  <span className={`text-sm font-bold ${formData.paid ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {formData.paid ? 'SIM' : 'NÃO'}
                  </span>
                </div>

                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    {editingExpense ? 'Salvar Alterações' : 'Confirmar Cadastro'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 py-12 text-center text-slate-400 text-sm">
        <p>© 2026 Construtora ProBuild. Sistema de Gestão Interna.</p>
      </footer>
    </div>
  );
}
