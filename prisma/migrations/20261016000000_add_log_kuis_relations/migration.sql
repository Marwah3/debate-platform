ALTER TABLE `log_kuis`
  ADD CONSTRAINT `log_kuis_ibfk_1`
  FOREIGN KEY (`id_user`) REFERENCES `users`(`id_user`)
  ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `log_kuis`
  ADD CONSTRAINT `log_kuis_ibfk_2`
  FOREIGN KEY (`id_modul`) REFERENCES `moduls`(`id_modul`)
  ON DELETE RESTRICT ON UPDATE NO ACTION;