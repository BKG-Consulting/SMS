import React from 'react';
import { AuditProgramPermissionMatrix } from '@/components/AuditProgramPermissionMatrix';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function AuditProgramPermissionsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-4 mb-4">
          <Link 
            href="/manage-institution" 
            className="flex items-center space-x-2 text-blue-600 hover:text-blue-700 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Institution Management</span>
          </Link>
        </div>
        
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Shield className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Audit Program Permissions</h1>
            <p className="text-gray-600 mt-1">
              Manage permissions for audit program operations and workflows
            </p>
          </div>
        </div>
      </div>

      {/* Info Card */}
      <Card className="mb-8 border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-blue-800">
            <Shield className="h-5 w-5" />
            <span>Permission Management</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-blue-700">
            <p>
              This interface allows you to manage permissions specifically for the Audit Program domain. 
              Each permission controls access to different operations within audit programs.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <h4 className="font-semibold mb-2">Permission Categories:</h4>
                <ul className="space-y-1 text-sm">
                  <li>• <strong>Core Operations:</strong> Create, read, update, delete audit programs</li>
                  <li>• <strong>Workflow:</strong> Commit, approve, reject audit programs</li>
                  <li>• <strong>Advanced Operations:</strong> Export data and full management</li>
                  <li>• <strong>Audit Management:</strong> Manage audits within programs</li>
                  <li>• <strong>Team Management:</strong> Assign team members</li>
                  <li>• <strong>Meeting Management:</strong> Schedule and manage meetings</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">How to Use:</h4>
                <ul className="space-y-1 text-sm">
                  <li>• Check/uncheck boxes to grant/revoke permissions</li>
                  <li>• Changes are saved automatically</li>
                  <li>• Use search to find specific roles</li>
                  <li>• Filter by permission categories</li>
                  <li>• Monitor assignment counts in the summary</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Permission Matrix */}
      <AuditProgramPermissionMatrix />
    </div>
  );
} 
                  <li>• Use search to find specific roles</li>
                  <li>• Filter by permission categories</li>
                  <li>• Monitor assignment counts in the summary</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Permission Matrix */}
      <AuditProgramPermissionMatrix />
    </div>
  );
} 
                  <li>• Use search to find specific roles</li>
                  <li>• Filter by permission categories</li>
                  <li>• Monitor assignment counts in the summary</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Permission Matrix */}
      <AuditProgramPermissionMatrix />
    </div>
  );
} 
                  <li>• Use search to find specific roles</li>
                  <li>• Filter by permission categories</li>
                  <li>• Monitor assignment counts in the summary</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Permission Matrix */}
      <AuditProgramPermissionMatrix />
    </div>
  );
} 