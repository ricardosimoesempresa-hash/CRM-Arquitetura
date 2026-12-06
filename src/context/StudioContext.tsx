import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import {
  AppView,
  AuditLogEntry,
  AuthUserProfile,
  DeliverableCategory,
  Lead,
  LeadViabilityNotes,
  LegalOrganKey,
  LegalStatus,
  OrganProtocol,
  Project,
  TeamMember,
  TechnicalStageKey,
  TechnicalStageStatus,
} from '../types/aec';

export type ArchitectTab = 'dashboard' | 'leads' | 'workspace' | 'equipe';
export type WorkspaceSubTab = 'trilhas' | 'cofre' | 'protocolos' | 'historico';

interface BriefingInput {
  demandType: Lead['demandType'];
  cityNeighborhood: string;
  propertyType: Lead['propertyType'];
  inCondominium: boolean;
  condominiumName?: string;
  docsInHand: string[];
  attachedFiles: string[];
  estimatedAreaM2: number;
  investmentRange: string;
  clientName: string;
  clientEmail: string;
  clientWhatsApp: string;
}

interface ConvertProjectOverrides {
  projectName: string;
  address: string;
  iptuNumber: string;
  matriculaNumber: string;
  clientEmail?: string;
}

interface StudioContextValue {
  // Auth state
  currentUser: AuthUserProfile | null;
  authLoading: boolean;
  isSigningIn: boolean;
  authError: string | null;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  signInWithGoogle: (acceptLgpd?: boolean) => Promise<boolean>;
  logout: () => Promise<void>;

  // Navigation
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  architectTab: ArchitectTab;
  setArchitectTab: (tab: ArchitectTab) => void;
  workspaceSubTab: WorkspaceSubTab;
  setWorkspaceSubTab: (tab: WorkspaceSubTab) => void;
  activeProjectId: string;
  setActiveProjectId: (id: string) => void;
  selectedLeadId: string | null;
  setSelectedLeadId: (id: string | null) => void;

  // Data
  leads: Lead[];
  projects: Project[];
  teamMembers: TeamMember[];
  isLoadingData: boolean;
  dataError: string | null;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Actions
  addLeadFromBriefing: (input: BriefingInput) => Promise<Lead | null>;
  updateLeadViability: (leadId: string, notes: LeadViabilityNotes) => Promise<void>;
  convertLeadToProject: (
    leadId: string,
    overrides?: ConvertProjectOverrides
  ) => Promise<Project | null>;
  updateProjectClientEmail: (projectId: string, clientEmail: string) => Promise<void>;

  requestStageApproval: (projectId: string, stageKey: TechnicalStageKey) => Promise<void>;
  updateTechnicalStageStatus: (
    projectId: string,
    stageKey: TechnicalStageKey,
    status: TechnicalStageStatus
  ) => Promise<void>;
  updateLegalTrackStatus: (
    projectId: string,
    organKey: LegalOrganKey,
    status: LegalStatus,
    protocolNumber?: string
  ) => Promise<void>;

  validateClientDoc: (projectId: string, docId: string) => Promise<void>;
  rejectClientDoc: (projectId: string, docId: string, reason: string) => Promise<void>;
  clientUploadDoc: (projectId: string, docId: string, fileName: string) => Promise<void>;

  uploadStudioDeliverable: (
    projectId: string,
    payload: {
      title: string;
      category: DeliverableCategory;
      stageKey?: TechnicalStageKey;
      rrtNumber?: string;
      isFinalDossier?: boolean;
    }
  ) => Promise<void>;

  addProtocol: (
    projectId: string,
    payload: { organ: string; protocolNumber: string; status: OrganProtocol['status'] }
  ) => Promise<void>;
  updateProtocolStatus: (
    projectId: string,
    protocolId: string,
    status: OrganProtocol['status']
  ) => Promise<void>;

  addComuniqueSe: (
    projectId: string,
    payload: {
      organ: string;
      description: string;
      deadlineDays: number;
      requiresClientAction: boolean;
    }
  ) => Promise<void>;
  resolveComuniqueSe: (projectId: string, comuniqueId: string) => Promise<void>;

  approveStageFormally: (
    projectId: string,
    stageKey: TechnicalStageKey,
    comment?: string
  ) => Promise<AuditLogEntry | null>;

  // Team Allowlist Actions (Admin only)
  addTeamMemberAction: (payload: {
    email: string;
    nomeCompleto: string;
    registroCau?: string;
    perfil: 'admin' | 'arquiteto';
  }) => Promise<boolean>;
  updateTeamMemberAction: (
    id: number,
    updates: { perfil?: 'admin' | 'arquiteto'; ativo?: boolean }
  ) => Promise<void>;
  deleteTeamMemberAction: (id: number) => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | undefined>(undefined);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<AuthUserProfile | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [activeView, setActiveViewState] = useState<AppView>('vitrine');
  const [architectTab, setArchitectTab] = useState<ArchitectTab>('dashboard');
  const [workspaceSubTab, setWorkspaceSubTab] = useState<WorkspaceSubTab>('trilhas');
  const [projects, setProjects] = useState<Project[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3800);
  }, []);

  const getFreshToken = useCallback(async (): Promise<string | null> => {
    if (auth.currentUser) {
      const fresh = await auth.currentUser.getIdToken();
      setIdToken(fresh);
      return fresh;
    }
    return idToken;
  }, [idToken]);

  const apiFetch = useCallback(
    async (url: string, options: RequestInit = {}, requireToken = true) => {
      const headers = new Headers(options.headers);
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }

      if (requireToken) {
        const token = await getFreshToken();
        if (!token) {
          throw new Error('Faça login para acessar esta funcionalidade.');
        }
        headers.set('Authorization', `Bearer ${token}`);
      }

      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Erro na requisição (${res.status}).`);
      }
      return data;
    },
    [getFreshToken]
  );

  const loadWorkspaceData = useCallback(
    async (userProfile: AuthUserProfile, token: string) => {
      setIsLoadingData(true);
      setDataError(null);
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const isStaff =
          userProfile.tipoConta === 'admin' || userProfile.tipoConta === 'arquiteto';

        const projRes = await fetch('/api/projects', { headers });
        if (!projRes.ok) {
          const err = await projRes.json().catch(() => ({}));
          throw new Error(err.error || 'Erro ao carregar projetos.');
        }
        const loadedProjects: Project[] = await projRes.json();
        setProjects(loadedProjects);
        if (loadedProjects.length > 0) {
          setActiveProjectId((prev) =>
            loadedProjects.some((p) => p.id === prev) ? prev : loadedProjects[0].id
          );
        } else {
          setActiveProjectId('');
        }

        if (isStaff) {
          const [leadsRes, teamRes] = await Promise.all([
            fetch('/api/leads', { headers }),
            fetch('/api/team', { headers }),
          ]);
          if (leadsRes.ok) {
            const loadedLeads: Lead[] = await leadsRes.json();
            setLeads(loadedLeads);
            if (loadedLeads.length > 0) {
              setSelectedLeadId((prev) =>
                prev && loadedLeads.some((l) => l.id === prev) ? prev : loadedLeads[0].id
              );
            }
          }
          if (teamRes.ok) {
            const loadedTeam: TeamMember[] = await teamRes.json();
            setTeamMembers(loadedTeam);
          }
        } else {
          setLeads([]);
          setTeamMembers([]);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Erro ao carregar dados do servidor.';
        setDataError(msg);
      } finally {
        setIsLoadingData(false);
      }
    },
    []
  );

  const refreshData = useCallback(async () => {
    if (!currentUser) return;
    const token = await getFreshToken();
    if (!token) return;
    await loadWorkspaceData(currentUser, token);
  }, [currentUser, getFreshToken, loadWorkspaceData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setCurrentUser(null);
        setIdToken(null);
        setProjects([]);
        setLeads([]);
        setTeamMembers([]);
        setActiveViewState('vitrine');
        setAuthLoading(false);
        return;
      }

      try {
        const token = await firebaseUser.getIdToken();
        setIdToken(token);
        const meRes = await fetch('/api/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!meRes.ok) {
          throw new Error('Não foi possível validar sua sessão no servidor.');
        }
        const meData = await meRes.json();
        const profile: AuthUserProfile = meData.user;
        setCurrentUser(profile);
        await loadWorkspaceData(profile, token);

        setActiveViewState((prev) => {
          if (prev !== 'vitrine') return prev;
          return profile.tipoConta === 'admin' || profile.tipoConta === 'arquiteto'
            ? 'arquiteto'
            : 'cliente';
        });
      } catch (err: unknown) {
        console.error('Erro ao inicializar sessão:', err);
        setAuthError(err instanceof Error ? err.message : 'Erro de autenticação.');
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsub();
  }, [loadWorkspaceData]);

  const signInWithGoogle = async (acceptLgpd = false): Promise<boolean> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const token = await cred.user.getIdToken();
      setIdToken(token);

      if (acceptLgpd) {
        await fetch('/api/me/lgpd', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }

      const meRes = await fetch('/api/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!meRes.ok) {
        const err = await meRes.json().catch(() => ({}));
        throw new Error(err.error || 'Erro ao autenticar usuário.');
      }
      const meData = await meRes.json();
      const profile: AuthUserProfile = meData.user;
      setCurrentUser(profile);
      await loadWorkspaceData(profile, token);

      if (profile.tipoConta === 'admin' || profile.tipoConta === 'arquiteto') {
        setActiveViewState('arquiteto');
        showToast(`Bem-vindo(a), ${profile.nome}. Acesso de ${profile.tipoConta} liberado.`);
      } else {
        setActiveViewState('cliente');
        showToast(`Bem-vindo(a), ${profile.nome}. Portal do Cliente conectado.`);
      }
      return true;
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Não foi possível concluir o login com Google.';
      setAuthError(msg);
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setCurrentUser(null);
    setIdToken(null);
    setProjects([]);
    setLeads([]);
    setTeamMembers([]);
    setActiveViewState('vitrine');
    showToast('Sessão encerrada com segurança.');
  };

  const setActiveView = (view: AppView) => {
    if (view === 'vitrine') {
      setActiveViewState('vitrine');
      return;
    }
    if (!currentUser) {
      setIsAuthModalOpen(true);
      return;
    }
    if (view === 'arquiteto' && currentUser.tipoConta === 'cliente') {
      showToast('Acesso restrito a arquitetos autorizados pelo escritório.');
      return;
    }
    setActiveViewState(view);
  };

  const addLeadFromBriefing = async (input: BriefingInput): Promise<Lead | null> => {
    try {
      const created: Lead = await apiFetch(
        '/api/leads',
        {
          method: 'POST',
          body: JSON.stringify({ ...input, aceitouLgpd: true }),
        },
        false
      );
      if (currentUser && (currentUser.tipoConta === 'admin' || currentUser.tipoConta === 'arquiteto')) {
        await refreshData();
      }
      showToast(`Briefing de ${input.clientName} salvo com sucesso no banco de dados.`);
      return created;
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao enviar briefing.');
      return null;
    }
  };

  const updateLeadViability = async (leadId: string, notes: LeadViabilityNotes) => {
    try {
      await apiFetch(`/api/leads/${leadId}/viability`, {
        method: 'PATCH',
        body: JSON.stringify(notes),
      });
      await refreshData();
      showToast('Estudo de viabilidade e zoneamento salvo.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao salvar viabilidade.');
    }
  };

  const convertLeadToProject = async (
    leadId: string,
    overrides?: ConvertProjectOverrides
  ): Promise<Project | null> => {
    try {
      const created: Project = await apiFetch(`/api/leads/${leadId}/convert`, {
        method: 'POST',
        body: JSON.stringify(overrides || {}),
      });
      await refreshData();
      setActiveProjectId(created.id);
      setArchitectTab('workspace');
      setWorkspaceSubTab('trilhas');
      showToast(`Projeto "${created.name}" criado e vinculado a ${created.clientEmail}.`);
      return created;
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao converter lead.');
      return null;
    }
  };

  const updateProjectClientEmail = async (projectId: string, clientEmail: string) => {
    try {
      await apiFetch(`/api/projects/${projectId}/client-email`, {
        method: 'PATCH',
        body: JSON.stringify({ clientEmail }),
      });
      await refreshData();
      showToast(`Obra vinculada ao e-mail ${clientEmail}.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar e-mail do cliente.');
    }
  };

  const requestStageApproval = async (projectId: string, stageKey: TechnicalStageKey) => {
    try {
      await apiFetch(`/api/projects/${projectId}/stages/${stageKey}/request-approval`, {
        method: 'POST',
      });
      await refreshData();
      showToast('Solicitação de aprovação enviada ao Portal do Cliente.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao solicitar aprovação.');
    }
  };

  const updateTechnicalStageStatus = async (
    projectId: string,
    stageKey: TechnicalStageKey,
    status: TechnicalStageStatus
  ) => {
    try {
      await apiFetch(`/api/projects/${projectId}/stages/${stageKey}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await refreshData();
      showToast(`Etapa atualizada para "${status}".`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar etapa.');
    }
  };

  const updateLegalTrackStatus = async (
    projectId: string,
    organKey: LegalOrganKey,
    status: LegalStatus,
    protocolNumber?: string
  ) => {
    try {
      await apiFetch(`/api/projects/${projectId}/legal/${organKey}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, protocolNumber }),
      });
      await refreshData();
      showToast('Status da trilha legal atualizado.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar trilha legal.');
    }
  };

  const validateClientDoc = async (projectId: string, docId: string) => {
    try {
      await apiFetch(`/api/projects/${projectId}/client-docs/${docId}/validate`, {
        method: 'POST',
      });
      await refreshData();
      showToast('Documento validado com sucesso.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao validar documento.');
    }
  };

  const rejectClientDoc = async (projectId: string, docId: string, reason: string) => {
    try {
      await apiFetch(`/api/projects/${projectId}/client-docs/${docId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      await refreshData();
      showToast('Documento recusado. Cliente notificado no Portal.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao recusar documento.');
    }
  };

  const clientUploadDoc = async (projectId: string, docId: string, fileName: string) => {
    try {
      await apiFetch(`/api/projects/${projectId}/client-docs/${docId}/upload`, {
        method: 'POST',
        body: JSON.stringify({ fileName }),
      });
      await refreshData();
      showToast(`Arquivo "${fileName}" enviado para análise do escritório.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao enviar documento.');
    }
  };

  const uploadStudioDeliverable = async (
    projectId: string,
    payload: {
      title: string;
      category: DeliverableCategory;
      stageKey?: TechnicalStageKey;
      rrtNumber?: string;
      isFinalDossier?: boolean;
    }
  ) => {
    try {
      await apiFetch(`/api/projects/${projectId}/deliverables`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await refreshData();
      showToast('Nova versão registrada no Cofre de Documentos.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao registrar versão.');
    }
  };

  const addProtocol = async (
    projectId: string,
    payload: { organ: string; protocolNumber: string; status: OrganProtocol['status'] }
  ) => {
    try {
      await apiFetch(`/api/projects/${projectId}/protocols`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await refreshData();
      showToast(`Protocolo ${payload.protocolNumber} registrado.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao registrar protocolo.');
    }
  };

  const updateProtocolStatus = async (
    projectId: string,
    protocolId: string,
    status: OrganProtocol['status']
  ) => {
    try {
      await apiFetch(`/api/projects/${projectId}/protocols/${protocolId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await refreshData();
      showToast(`Protocolo atualizado para "${status}".`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar protocolo.');
    }
  };

  const addComuniqueSe = async (
    projectId: string,
    payload: {
      organ: string;
      description: string;
      deadlineDays: number;
      requiresClientAction: boolean;
    }
  ) => {
    try {
      await apiFetch(`/api/projects/${projectId}/comunique-se`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await refreshData();
      showToast('Exigência (Comunique-se) registrada com alerta de prazo.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao registrar exigência.');
    }
  };

  const resolveComuniqueSe = async (projectId: string, comuniqueId: string) => {
    try {
      await apiFetch(`/api/projects/${projectId}/comunique-se/${comuniqueId}/resolve`, {
        method: 'POST',
      });
      await refreshData();
      showToast('Comunique-se marcado como Respondido.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao responder exigência.');
    }
  };

  const approveStageFormally = async (
    projectId: string,
    stageKey: TechnicalStageKey,
    comment?: string
  ): Promise<AuditLogEntry | null> => {
    try {
      const log: AuditLogEntry = await apiFetch(
        `/api/projects/${projectId}/stages/${stageKey}/approve`,
        {
          method: 'POST',
          body: JSON.stringify({ comment }),
        }
      );
      await refreshData();
      showToast(
        'Etapa aprovada formalmente! Próxima fase liberada e registrada no Histórico Jurídico.'
      );
      return log;
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao aprovar etapa.');
      return null;
    }
  };

  const addTeamMemberAction = async (payload: {
    email: string;
    nomeCompleto: string;
    registroCau?: string;
    perfil: 'admin' | 'arquiteto';
  }): Promise<boolean> => {
    try {
      await apiFetch('/api/team', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await refreshData();
      showToast(`E-mail ${payload.email} autorizado como ${payload.perfil}.`);
      return true;
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao adicionar membro.');
      return false;
    }
  };

  const updateTeamMemberAction = async (
    id: number,
    updates: { perfil?: 'admin' | 'arquiteto'; ativo?: boolean }
  ) => {
    try {
      await apiFetch(`/api/team/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      await refreshData();
      showToast('Permissões da equipe atualizadas.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar equipe.');
    }
  };

  const deleteTeamMemberAction = async (id: number) => {
    try {
      await apiFetch(`/api/team/${id}`, {
        method: 'DELETE',
      });
      await refreshData();
      showToast('E-mail removido da lista de permissões.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao remover membro.');
    }
  };

  return (
    <StudioContext.Provider
      value={{
        currentUser,
        authLoading,
        isSigningIn,
        authError,
        isAuthModalOpen,
        setIsAuthModalOpen,
        signInWithGoogle,
        logout,
        activeView,
        setActiveView,
        architectTab,
        setArchitectTab,
        workspaceSubTab,
        setWorkspaceSubTab,
        activeProjectId,
        setActiveProjectId,
        selectedLeadId,
        setSelectedLeadId,
        leads,
        projects,
        teamMembers,
        isLoadingData,
        dataError,
        toastMessage,
        showToast,
        addLeadFromBriefing,
        updateLeadViability,
        convertLeadToProject,
        updateProjectClientEmail,
        requestStageApproval,
        updateTechnicalStageStatus,
        updateLegalTrackStatus,
        validateClientDoc,
        rejectClientDoc,
        clientUploadDoc,
        uploadStudioDeliverable,
        addProtocol,
        updateProtocolStatus,
        addComuniqueSe,
        resolveComuniqueSe,
        approveStageFormally,
        addTeamMemberAction,
        updateTeamMemberAction,
        deleteTeamMemberAction,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
};

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio deve ser usado dentro de StudioProvider');
  }
  return ctx;
}
