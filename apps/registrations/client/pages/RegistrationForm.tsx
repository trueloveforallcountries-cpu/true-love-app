import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/Dialog";
import { FormItem, FormLabel, FormControl } from "../components/Form";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../components/Select";
import { DatePicker } from "../components/DatePicker";
import { useRegistrations, useCreateRegistration, useUpdateRegistration } from "../data";
import type { Registration } from "../data";

export default function RegistrationForm() {
  const { id } = useParams();
  const close = useNavigate();
  const registrations = useRegistrations();
  const create = useCreateRegistration();
  const update = useUpdateRegistration();

  const existing = id ? registrations.find((r) => r.id === id) : undefined;

  const [fields, setFields] = useState<Omit<Registration, "id">>({
    timestamp: "",
    fullName: "",
    whatsapp: "",
    gender: "Female",
    date: "",
    email: "",
    country: "",
    regionCity: "",
    occupation: "",
    maritalStatus: "Single",
    whyJoin: "",
    emergencyContact: "",
    declaration: "",
  });

  useEffect(() => {
    if (!existing) return;
    const { id: _id, ...rest } = existing;
    setFields(rest);
  }, [existing]);

  const ready = !id || !!existing;

  const onClose = () => (id ? close(`/registrations/${id}`) : close("/registrations"));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (id) await update(id, fields);
    else await create(fields);
    onClose();
  }

  return (
    <Dialog sheet open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{id ? "Edit Registration" : "New Registration"}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={onSubmit}>
          <FormItem>
            <FormLabel>Timestamp</FormLabel>
            <FormControl>
              <Input type="datetime-local" value={fields.timestamp} onChange={(e) => setFields({ ...fields, timestamp: e.target.value })} />
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>Full name</FormLabel>
            <FormControl>
              <Input value={fields.fullName} onChange={(e) => setFields({ ...fields, fullName: e.target.value })} />
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>WhatsApp phone</FormLabel>
            <FormControl>
              <Input value={fields.whatsapp} onChange={(e) => setFields({ ...fields, whatsapp: e.target.value })} />
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>Gender</FormLabel>
            <FormControl>
              <Select value={fields.gender} onValueChange={(gender) => setFields({ ...fields, gender })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>Date</FormLabel>
            <FormControl>
              <DatePicker value={fields.date} onValueChange={(date) => setFields({ ...fields, date })} />
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>Email</FormLabel>
            <FormControl>
              <Input type="email" value={fields.email} onChange={(e) => setFields({ ...fields, email: e.target.value })} />
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>Country</FormLabel>
            <FormControl>
              <Input value={fields.country} onChange={(e) => setFields({ ...fields, country: e.target.value })} />
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>Region/City</FormLabel>
            <FormControl>
              <Input value={fields.regionCity} onChange={(e) => setFields({ ...fields, regionCity: e.target.value })} />
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>Occupation</FormLabel>
            <FormControl>
              <Input value={fields.occupation} onChange={(e) => setFields({ ...fields, occupation: e.target.value })} />
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>Marital status</FormLabel>
            <FormControl>
              <Select value={fields.maritalStatus} onValueChange={(maritalStatus) => setFields({ ...fields, maritalStatus })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Single">Single</SelectItem>
                  <SelectItem value="Married">Married</SelectItem>
                  <SelectItem value="Divorced">Divorced</SelectItem>
                  <SelectItem value="Widowed">Widowed</SelectItem>
                </SelectContent>
              </Select>
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>Why join</FormLabel>
            <FormControl>
              <Textarea value={fields.whyJoin} onChange={(e) => setFields({ ...fields, whyJoin: e.target.value })} />
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>Emergency contact name and phone</FormLabel>
            <FormControl>
              <Input value={fields.emergencyContact} onChange={(e) => setFields({ ...fields, emergencyContact: e.target.value })} />
            </FormControl>
          </FormItem>
          <FormItem>
            <FormLabel>Declaration</FormLabel>
            <FormControl>
              <Textarea value={fields.declaration} onChange={(e) => setFields({ ...fields, declaration: e.target.value })} />
            </FormControl>
          </FormItem>
          <DialogFooter>
            <Button type="button" variant="tertiary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!ready}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
// build_app 1ce8fed5
