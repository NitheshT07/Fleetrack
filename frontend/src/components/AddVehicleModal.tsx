// import { useState } from 'react';
// import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
// import { Button } from './ui/button';
// import { Input } from './ui/input';
// import { Label } from './ui/label';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
// import { toast } from 'sonner@2.0.3';
// import { Upload } from 'lucide-react';

// interface AddVehicleModalProps {
//   open: boolean;
//   onClose: () => void;
// }

// export const AddVehicleModal = ({ open, onClose }: AddVehicleModalProps) => {
//   const [formData, setFormData] = useState({
//     vehicleNo: '',
//     type: '',
//     model: '',
//     purchaseDate: '',
//     insuranceExpiry: ''
//   });

//   const handleSubmit = (e: React.FormEvent) => {
//     e.preventDefault();
//     toast.success('Vehicle added successfully!');
//     onClose();
//     setFormData({
//       vehicleNo: '',
//       type: '',
//       model: '',
//       purchaseDate: '',
//       insuranceExpiry: ''
//     });
//   };

//   return (
//     <Dialog open={open} onOpenChange={onClose}>
//       <DialogContent className="max-w-2xl">
//         <DialogHeader>
//           <DialogTitle>Add New Vehicle</DialogTitle>
//           <DialogDescription>
//             Fill in the vehicle details below to add it to your fleet.
//           </DialogDescription>
//         </DialogHeader>

//         <form onSubmit={handleSubmit} className="space-y-6">
//           <div className="grid grid-cols-2 gap-4">
//             <div className="space-y-2">
//               <Label htmlFor="vehicleNo">Vehicle Number *</Label>
//               <Input
//                 id="vehicleNo"
//                 placeholder="TN-01-AB-1234"
//                 value={formData.vehicleNo}
//                 onChange={(e) => setFormData({ ...formData, vehicleNo: e.target.value })}
//                 required
//               />
//             </div>

//             <div className="space-y-2">
//               <Label htmlFor="type">Vehicle Type *</Label>
//               <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
//                 <SelectTrigger>
//                   <SelectValue placeholder="Select type" />
//                 </SelectTrigger>
//                 <SelectContent>
//                   <SelectItem value="Truck">Truck</SelectItem>
//                   <SelectItem value="Van">Van</SelectItem>
//                   <SelectItem value="Container">Container</SelectItem>
//                   <SelectItem value="Pickup">Pickup</SelectItem>
//                 </SelectContent>
//               </Select>
//             </div>

//             <div className="space-y-2">
//               <Label htmlFor="model">Model *</Label>
//               <Input
//                 id="model"
//                 placeholder="Tata LPT 1613"
//                 value={formData.model}
//                 onChange={(e) => setFormData({ ...formData, model: e.target.value })}
//                 required
//               />
//             </div>

//             <div className="space-y-2">
//               <Label htmlFor="purchaseDate">Purchase Date *</Label>
//               <Input
//                 id="purchaseDate"
//                 type="date"
//                 value={formData.purchaseDate}
//                 onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
//                 required
//               />
//             </div>

//             <div className="space-y-2">
//               <Label htmlFor="insuranceExpiry">Insurance Expiry *</Label>
//               <Input
//                 id="insuranceExpiry"
//                 type="date"
//                 value={formData.insuranceExpiry}
//                 onChange={(e) => setFormData({ ...formData, insuranceExpiry: e.target.value })}
//                 required
//               />
//             </div>
//           </div>

//           <div className="space-y-2">
//             <Label>Upload Documents</Label>
//             <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl p-8 text-center hover:border-purple-500 dark:hover:border-cyan-500 transition-colors cursor-pointer">
//               <Upload className="mx-auto mb-2 text-gray-400" size={32} />
//               <p className="text-gray-600 dark:text-gray-400">
//                 Click to upload or drag and drop
//               </p>
//               <p className="text-gray-500 dark:text-gray-500">
//                 PDF, PNG, JPG (max. 10MB)
//               </p>
//             </div>
//           </div>

//           <div className="flex gap-3 justify-end">
//             <Button type="button" variant="outline" onClick={onClose}>
//               Cancel
//             </Button>
//             <Button type="submit" className="bg-gradient-to-r from-purple-500 to-purple-600 dark:from-cyan-500 dark:to-purple-600 text-white">
//               Add Vehicle
//             </Button>
//           </div>
//         </form>
//       </DialogContent>
//     </Dialog>
//   );
// };


import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';
import { Vehicle } from '../types';
import { Mic, MicOff } from 'lucide-react';

type VoiceField = 'vehicleNo' | 'type' | 'model' | 'purchaseDate' | 'insuranceExpiry';

type SpeechRecognitionEventLike = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

const vehicleTypes = ['Truck', 'Van', 'Container', 'Pickup'];
const voiceFieldLabels: Record<VoiceField, string> = {
  vehicleNo: 'vehicle number',
  type: 'vehicle type',
  model: 'model',
  purchaseDate: 'purchase date',
  insuranceExpiry: 'insurance expiry date',
};

interface AddVehicleModalProps {
  open: boolean;
  onClose: () => void;
  vehicle?: Vehicle | null; // For edit mode
}

export const AddVehicleModal = ({ open, onClose, vehicle }: AddVehicleModalProps) => {
  const isEditMode = !!vehicle;
  const [formData, setFormData] = useState({
    vehicleNo: '',
    type: '',
    model: '',
    purchaseDate: '',
    insuranceExpiry: '',
    status: 'Active'
  });
  const [listeningField, setListeningField] = useState<VoiceField | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Load vehicle data when editing
  useEffect(() => {
    if (vehicle && open) {
      setFormData({
        vehicleNo: vehicle.vehicleNo || '',
        type: vehicle.type || '',
        model: vehicle.model || '',
        purchaseDate: vehicle.purchaseDate ? new Date(vehicle.purchaseDate).toISOString().split('T')[0] : '',
        insuranceExpiry: vehicle.insuranceExpiry ? new Date(vehicle.insuranceExpiry).toISOString().split('T')[0] : '',
        status: vehicle.status || 'Active'
      });
    } else if (!vehicle && open) {
      // Reset form for add mode
      setFormData({
        vehicleNo: '',
        type: '',
        model: '',
        purchaseDate: '',
        insuranceExpiry: '',
        status: 'Active'
      });
    }
  }, [vehicle, open]);

  useEffect(() => {
    if (!open && recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
      setListeningField(null);
    }
  }, [open]);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  const handleVoiceInput = (field: VoiceField) => {
    if (listeningField === field) {
      recognitionRef.current?.stop();
      return;
    }

    const speechWindow = window as SpeechRecognitionWindow;
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      toast.error('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    recognitionRef.current?.stop();
    const recognition = new Recognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let transcript = event.results[0]?.[0]?.transcript?.trim() || '';
      if (!transcript) {
        toast.error('No speech was recognized. Please try again.');
        return;
      }

      if (field === 'type') {
        const matchedType = vehicleTypes.find((type) => transcript.toLowerCase().includes(type.toLowerCase()));
        if (!matchedType) {
          toast.error(`Say one of these vehicle types: ${vehicleTypes.join(', ')}.`);
          return;
        }
        transcript = matchedType;
      }

      if (field === 'purchaseDate' || field === 'insuranceExpiry') {
        const isoDate = transcript.match(/\b(\d{4})[-/ ](\d{1,2})[-/ ](\d{1,2})\b/);
        const parsedDate = isoDate
          ? new Date(Number(isoDate[1]), Number(isoDate[2]) - 1, Number(isoDate[3]))
          : new Date(transcript);

        if (Number.isNaN(parsedDate.getTime())) {
          toast.error('Could not read that date. Say the month, day, and year, then review it.');
          return;
        }

        const year = parsedDate.getFullYear();
        const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
        const day = String(parsedDate.getDate()).padStart(2, '0');
        transcript = `${year}-${month}-${day}`;
      }

      setFormData((current) => ({ ...current, [field]: transcript }));
      toast.success(`${voiceFieldLabels[field]} entered. Review it before saving.`);
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        toast.error('Microphone access was denied. Allow it in your browser settings.');
      } else if (event.error === 'no-speech') {
        toast.error('No speech was detected. Please try again.');
      } else {
        toast.error('Voice input failed. You can still type this field.');
      }
    };

    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
        setListeningField(null);
      }
    };

    recognitionRef.current = recognition;
    setListeningField(field);
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListeningField(null);
      toast.error('Could not start voice input. Please try again.');
    }
  };

  const voiceButton = (field: VoiceField) => (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={`${listeningField === field ? 'Stop' : 'Speak'} ${voiceFieldLabels[field]}`}
      aria-pressed={listeningField === field}
      title={`${listeningField === field ? 'Stop' : 'Speak'} ${voiceFieldLabels[field]}`}
      className={`shrink-0 ${listeningField === field ? 'border-red-500 text-red-600' : 'text-teal-700 dark:text-teal-300'}`}
      onClick={() => handleVoiceInput(field)}
    >
      {listeningField === field ? <MicOff size={17} /> : <Mic size={17} />}
    </Button>
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const requiredFields = [
      formData.vehicleNo,
      formData.type,
      formData.model,
      formData.purchaseDate,
      formData.insuranceExpiry,
    ];
    if (requiredFields.some((value) => !value.trim())) {
      toast.error('Please complete all required vehicle fields.');
      return;
    }

    try {
      const { vehicleApi } = await import('../api/vehicleApi');
      
      if (isEditMode && vehicle?._id) {
        const result = await vehicleApi.update(vehicle._id, formData);
        if (!result.success) throw new Error(result.message || 'Failed to update vehicle');
        toast.success("Vehicle updated successfully!");
      } else {
        const result = await vehicleApi.add(formData);
        if (!result.success) throw new Error(result.message || 'Failed to add vehicle');
        toast.success("Vehicle added successfully!");
      }

      onClose();

      if (!isEditMode) {
        setFormData({
          vehicleNo: '',
          type: '',
          model: '',
          purchaseDate: '',
          insuranceExpiry: '',
          status: 'Active'
        });
      }

    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || `Failed to ${isEditMode ? 'update' : 'add'} vehicle`);
      console.error(error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Vehicle' : 'Add New Vehicle'}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Update the vehicle details below.' : 'Fill in the vehicle details below to add it to your fleet.'}
          </DialogDescription>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Voice input uses your browser’s speech service. Review all recognized details before saving.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">

            <div className="space-y-2">
              <Label htmlFor="vehicleNo">Vehicle Number *</Label>
              <Input
                id="vehicleNo"
                value={formData.vehicleNo}
                onChange={(e) => setFormData({ ...formData, vehicleNo: e.target.value })}
                required
              />
              {voiceButton('vehicleNo')}
            </div>

            <div className="space-y-2">
              <Label>Vehicle Type *</Label>
              <div className="flex items-center gap-2">
                <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Truck">Truck</SelectItem>
                    <SelectItem value="Van">Van</SelectItem>
                    <SelectItem value="Container">Container</SelectItem>
                    <SelectItem value="Pickup">Pickup</SelectItem>
                  </SelectContent>
                </Select>
                {voiceButton('type')}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="model">Model *</Label>
              <Input
                id="model"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                required
              />
              {voiceButton('model')}
            </div>

            <div className="space-y-2">
              <Label>Purchase Date *</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  value={formData.purchaseDate}
                  onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                  required
                />
                {voiceButton('purchaseDate')}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Insurance Expiry *</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  value={formData.insuranceExpiry}
                  onChange={(e) => setFormData({ ...formData, insuranceExpiry: e.target.value })}
                  required
                />
                {voiceButton('insuranceExpiry')}
              </div>
            </div>

          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
              {isEditMode ? 'Update Vehicle' : 'Add Vehicle'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
