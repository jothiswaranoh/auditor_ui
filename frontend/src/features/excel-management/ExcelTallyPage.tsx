import { FileSpreadsheet, UploadCloud } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AutoTallyWorkflow } from '@/features/tally/AutoTallyWorkflow'
import { ManualExcelWorkflow } from './ManualExcelWorkflow'

export function ExcelTallyPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Excel & Tally"
        description="Edit and validate accounting spreadsheets manually or run automated field-mapped Tally imports."
      />

      <Tabs defaultValue="manual" className="w-full">
        <TabsList>
          <TabsTrigger value="manual">
            <FileSpreadsheet className="h-4 w-4" />
            Manual Excel Management
          </TabsTrigger>
          <TabsTrigger value="tally">
            <UploadCloud className="h-4 w-4" />
            Auto Import to Tally
          </TabsTrigger>
        </TabsList>

        <TabsContent value="manual">
          <ManualExcelWorkflow />
        </TabsContent>

        <TabsContent value="tally">
          <AutoTallyWorkflow />
        </TabsContent>
      </Tabs>
    </div>
  )
}
