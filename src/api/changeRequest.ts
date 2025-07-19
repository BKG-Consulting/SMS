export interface ChangeRequest {
  id: string;
  documentId: string;
  requestedById: string;
  clauseNumber: string;
  currentClause: string;
  proposedChange: string;
  justification: string;
  status: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'APPLIED';
  createdAt: string;
  updatedAt: string;
  document?: {
    id: string;
    title: string;
    ownerId: string;
  };
  requestedBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    department?: {
      id: string;
      name: string;
      code: string;
    };
  };
  approvals?: Array<{
    id: string;
    approvedById: string;
    status: 'APPROVED' | 'REJECTED';
    comment?: string;
    createdAt: string;
    approvedBy?: {
      id: string;
      firstName: string;
      lastName: string;
      role?: {
        name: string;
      };
    };
  }>;
}

export interface CreateChangeRequestData {
  clauseNumber: string;
  currentClause: string;
  proposedChange: string;
  justification: string;
}

export interface ApprovalData {
  comment?: string;
}

export interface VerificationData {
  verified: boolean;
  comment?: string;
}

// Get all change requests for the tenant (filtered by user role)
export async function fetchChangeRequests(token: string): Promise<ChangeRequest[]> {
  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/change-requests`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch change requests');
    }

    const data = await response.json();
    return data.changeRequests || [];
  } catch (error) {
    console.error('Error fetching change requests:', error);
    throw error;
  }
}

// Get change requests with optional filtering parameters
export async function getChangeRequests(token: string, params?: { status?: string }): Promise<{ changeRequests: ChangeRequest[] }> {
  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const url = new URL(`${API_BASE_URL}/change-requests`);
    
    if (params?.status && params.status !== 'all') {
      url.searchParams.append('status', params.status);
    }

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch change requests');
    }

    const data = await response.json();
    return { changeRequests: data.changeRequests || [] };
  } catch (error) {
    console.error('Error fetching change requests:', error);
    throw error;
  }
}

// Get specific change request
export async function fetchChangeRequestById(id: string, token: string): Promise<ChangeRequest> {
  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/change-requests/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch change request');
    }

    const data = await response.json();
    return data.changeRequest;
  } catch (error) {
    console.error('Error fetching change request:', error);
    throw error;
  }
}

// Alias for getChangeRequest (for backward compatibility)
export const getChangeRequest = fetchChangeRequestById;

// Submit change request (via document routes)
export async function submitChangeRequest(
  documentId: string,
  changeRequestData: {
    clauseNumber: string;
    currentClause: string;
    proposedChange: string;
    justification: string;
  },
  token: string
): Promise<ChangeRequest> {
  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}/change-request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(changeRequestData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to submit change request');
    }

    const data = await response.json();
    return data.changeRequest;
  } catch (error) {
    console.error('Error submitting change request:', error);
    throw error;
  }
}

// HOD approves change request from their department
export async function approveChangeRequest(
  id: string,
  comment: string,
  token: string
): Promise<ChangeRequest> {
  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/change-requests/${id}/approve`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ comment }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to approve change request');
    }

    const data = await response.json();
    return data.changeRequest;
  } catch (error) {
    console.error('Error approving change request:', error);
    throw error;
  }
}

// HOD rejects change request from their department
export async function rejectChangeRequest(
  id: string,
  comment: string,
  token: string
): Promise<ChangeRequest> {
  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/change-requests/${id}/reject`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ comment }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to reject change request');
    }

    const data = await response.json();
    return data.changeRequest;
  } catch (error) {
    console.error('Error rejecting change request:', error);
    throw error;
  }
}

// Principal verifies HOD approval
export async function verifyChangeRequest(
  id: string,
  verified: boolean,
  comment: string,
  token: string
): Promise<ChangeRequest> {
  try {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/change-requests/${id}/verify`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ verified, comment }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to verify change request');
    }

    const data = await response.json();
    return data.changeRequest;
  } catch (error) {
    console.error('Error verifying change request:', error);
    throw error;
  }
}

// MR (Document Custodian) applies approved change request
export async function applyChangeRequest(
  id: string,
  file: File,
  token: string
): Promise<ChangeRequest> {
  try {
    console.log('API: Starting applyChangeRequest', { id, fileName: file.name, fileSize: file.size });
    
    const formData = new FormData();
    formData.append('file', file);

    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const url = `${API_BASE_URL}/change-requests/${id}/apply`;
    console.log('API: Making request to', url);

    const response = await fetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    console.log('API: Response status', response.status);
    console.log('API: Response headers', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorText = await response.text();
      console.error('API: Error response text', errorText);
      
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch (e) {
        errorData = { message: errorText };
      }
      
      console.error('API: Parsed error data', errorData);
      throw new Error(errorData.message || 'Failed to apply change request');
    }

    const data = await response.json();
    console.log('API: Success response', data);
    return data.changeRequest;
  } catch (error) {
    console.error('API: Error applying change request:', error);
    throw error;
  }
}