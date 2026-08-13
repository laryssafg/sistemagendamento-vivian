import React, { useState } from 'react';
import { Procedure, Client, Appointment } from '../types';
import { WizardProgressBar } from '../components/wizard/WizardProgressBar';
import { Step1Procedure } from '../components/wizard/Step1Procedure';
import { Step2Date } from '../components/wizard/Step2Date';
import { Step3TimeSlot } from '../components/wizard/Step3TimeSlot';
import { Step4ClientForm } from '../components/wizard/Step4ClientForm';
import { Step5Summary } from '../components/wizard/Step5Summary';
import { Step6Confirmation } from '../components/wizard/Step6Confirmation';
import { Sparkles, Calendar, ShieldCheck, PhoneCall } from 'lucide-react';

export const PublicBookingPage: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(1);

  // Estado do Agendamento Em Andamento
  const [selectedProcedures, setSelectedProcedures] = useState<Procedure[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [clientData, setClientData] = useState<Client | null>(null);
  const [completedAppointment, setCompletedAppointment] = useState<Appointment | null>(null);

  const WIZARD_STEPS = ['Procedimento', 'Data', 'Horário', 'Seus Dados', 'Confirmação'];

  // Procedimento unificado (se houver 1 ou mais)
  const combinedProcedure: Procedure | null = selectedProcedures.length === 0
    ? null
    : selectedProcedures.length === 1
    ? selectedProcedures[0]
    : {
        id: selectedProcedures.map((p) => p.id).join(','),
        name: selectedProcedures.map((p) => p.name).join(' + '),
        description: selectedProcedures.map((p) => p.name).join(', '),
        duration_minutes: selectedProcedures.reduce((acc, p) => acc + p.duration_minutes, 0),
        price: selectedProcedures.reduce((acc, p) => acc + p.price, 0),
        active: true,
        image_url: selectedProcedures[0]?.image_url,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

  const handleToggleProcedure = (proc: Procedure) => {
    setSelectedProcedures((prev) => {
      const exists = prev.some((p) => p.id === proc.id);
      if (exists) {
        return prev.filter((p) => p.id !== proc.id);
      } else {
        return [...prev, proc];
      }
    });
  };

  const handleStepClick = (stepNum: number) => {
    if (stepNum < currentStep) {
      setCurrentStep(stepNum);
    }
  };

  const handleNewBooking = () => {
    setSelectedProcedures([]);
    setSelectedDate('');
    setSelectedTimeSlot('');
    setClientData(null);
    setCompletedAppointment(null);
    setCurrentStep(1);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F6] flex flex-col font-sans">
      {/* Header Público do Estúdio */}
      <header className="bg-white/50 backdrop-blur-xl border-b border-white/60 py-4 px-4 sm:px-8 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl overflow-hidden border border-white/80 shadow-xs shrink-0 bg-white">
              <img
                src="https://i.imgur.com/fEXf4WQ.jpeg"
                alt="Logo Vih Ensina Nails"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <span className="font-serif italic text-2xl text-[#8B5E5E] leading-tight block font-normal">
                Vih Ensina Nails
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#A68A8A] block font-semibold">
                Studio de Manicure
              </span>
            </div>
          </div>

          <a
            href="/admin/login"
            onClick={(e) => {
              e.preventDefault();
              window.history.pushState({}, '', '/admin/login');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="text-xs font-semibold text-[#8B5E5E] bg-white/70 hover:bg-white border border-white/80 px-4 py-2 rounded-2xl shadow-2xs backdrop-blur-md transition-all flex items-center gap-1.5"
          >
            <span>Área Administrativa</span>
            <span>&rarr;</span>
          </a>
        </div>
      </header>

      {/* Progress Bar (Apenas se ainda não estiver na confirmação final) */}
      {!completedAppointment && (
        <WizardProgressBar
          currentStep={currentStep}
          totalSteps={5}
          steps={WIZARD_STEPS}
          onStepClick={handleStepClick}
        />
      )}

      {/* Conteúdo Principal do Wizard */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="bg-white/40 backdrop-blur-md rounded-[32px] border border-white/60 p-6 sm:p-8 shadow-sm">
          {completedAppointment ? (
            <Step6Confirmation
              appointment={completedAppointment}
              onNewBooking={handleNewBooking}
            />
          ) : (
            <div>
              {currentStep === 1 && (
                <Step1Procedure
                  selectedProcedures={selectedProcedures}
                  onToggleProcedure={handleToggleProcedure}
                  onNext={() => setCurrentStep(2)}
                />
              )}

              {currentStep === 2 && combinedProcedure && (
                <Step2Date
                  selectedProcedure={combinedProcedure}
                  selectedDate={selectedDate}
                  onSelectDate={(dStr) => setSelectedDate(dStr)}
                  onNext={() => setCurrentStep(3)}
                  onBack={() => setCurrentStep(1)}
                />
              )}

              {currentStep === 3 && combinedProcedure && selectedDate && (
                <Step3TimeSlot
                  selectedProcedure={combinedProcedure}
                  selectedDate={selectedDate}
                  selectedTimeSlot={selectedTimeSlot}
                  onSelectTimeSlot={(slot) => setSelectedTimeSlot(slot)}
                  onNext={() => setCurrentStep(4)}
                  onBack={() => setCurrentStep(2)}
                />
              )}

              {currentStep === 4 && (
                <Step4ClientForm
                  initialCpf={clientData?.cpf}
                  initialClientData={clientData || undefined}
                  onClientReady={(c) => setClientData(c)}
                  onNext={() => setCurrentStep(5)}
                  onBack={() => setCurrentStep(3)}
                />
              )}

              {currentStep === 5 && combinedProcedure && selectedDate && selectedTimeSlot && clientData && (
                <Step5Summary
                  procedure={combinedProcedure}
                  dateStr={selectedDate}
                  timeSlot={selectedTimeSlot}
                  client={clientData}
                  onSuccess={(app) => {
                    setCompletedAppointment(app);
                    setCurrentStep(6);
                  }}
                  onBackToSlots={() => setCurrentStep(3)}
                  onBack={() => setCurrentStep(4)}
                />
              )}
            </div>
          )}
        </div>
      </main>

      {/* Rodapé do Agendamento */}
      <footer className="bg-white/40 backdrop-blur-md border-t border-white/60 py-4 px-4 text-center text-xs text-[#A68A8A]">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>&copy; {new Date().getFullYear()} Gloss & Glam Studio &bull; Agendamento de Manicure</p>
          <div className="flex items-center gap-1.5 text-[#8B5E5E]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span className="font-medium">Reserva segura com confirmação instantânea</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
